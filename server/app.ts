import express from 'express'
import type { Request, ErrorRequestHandler } from 'express'
import { existsSync } from 'node:fs'
import { z } from 'zod'
import { available, defaults, models, settingsSchema, nameSchema, audioModels, keys } from './config.ts'
import { duration, formats, objective, parts, skills, types } from '../shared/domain.ts'
import type { Entry, Exercise, Kind, Material } from '../shared/domain.ts'
import { assess, generate } from './ai/practice.ts'
import { complete as defaultComplete } from './ai/providers.ts'
import { Store } from './database.ts'
import { evaluate, productiveBand } from './scoring.ts'
import { Speech, recording } from './speech.ts'
import { UserError } from './errors.ts'

const submission = z.object({
  id: z.uuid(),
  exerciseId: z.string().min(1).max(80),
  seconds: z.number().int().min(0).max(31536000),
  answers: z
    .array(z.union([z.string().max(2500), z.array(z.string().max(2500)).max(20)]))
    .max(40)
    .optional(),
  essay: z.string().trim().max(40000).optional(),
  audio: z.string().max(25600100).optional(),
})
const generation = z.object({
  skill: z.enum(skills),
  part: z.number().int().min(1),
  topic: z.string().trim().max(500).default(''),
  focus: z.enum(Object.keys(types) as [Kind, ...Kind[]]).optional(),
})
const profileId = (req: Request) => req.header('X-Profile') || 'default'

export function application(store: Store, speech: Speech, complete = defaultComplete) {
  const app = express()
  const grading = new Map<string, Promise<void>>()
  app.disable('x-powered-by')
  app.use(
    '/api',
    (req, res, next) => {
      const origin = req.header('origin')
      if (
        !['127.0.0.1', 'localhost', '[::1]'].includes(req.hostname) ||
        (origin && origin !== 'http://' + req.header('host')) ||
        (req.method !== 'GET' && !req.is('application/json'))
      )
        return res.status(403).json({ error: 'Acesse pelo endereço local do Bandly.' })
      res.set('Cache-Control', 'no-store')
      next()
    },
    express.json({ limit: '26mb' }),
  )

  async function exercise(entry: Entry, material: Material, review = false): Promise<Exercise> {
    const listening = entry.skill === 'listening'
    const audio = listening ? await speech.prepare(entry.id, material.passage) : undefined
    return {
      ...entry,
      audio,
      passage: listening && !review ? '' : material.passage,
      speech: listening && !audio ? material.passage : undefined,
      questions: material.questions.map(({ answers, explanation, ...question }) => question),
    }
  }
  app.get('/api/home', (req, res) => {
    const profile = profileId(req)
    res.json({
      profiles: store.profiles(),
      profile,
      settings: store.settings(profile),
      defaults,
      available: available(),
      models,
      audioModels,
      bank: store.list(),
      attempts: store.history(profile),
      breakdown: Object.fromEntries(skills.map((s) => [s, store.breakdown(profile, s)])),
    })
  })
  app.post('/api/profiles', (req, res) => {
    const name = nameSchema.parse(req.body.name)
    res.json({ id: store.save({ ...defaults, name }) })
  })
  app.put('/api/settings', (req, res) => {
    const profile = profileId(req)
    store.settings(profile)
    const settings = settingsSchema.parse(req.body.settings)
    const sessionKeys = z
      .partialRecord(
        z.enum(['anthropic', 'gemini', 'openai', 'compatible']),
        z
          .string()
          .trim()
          .regex(/^[!-~]{5,500}$/),
      )
      .parse(req.body.keys || {})
    store.save(settings, profile)
    Object.assign(keys, sessionKeys)
    res.json({ saved: true })
  })
  app.post('/api/generate', async (req, res) => {
    const { skill, part, focus, topic } = generation.parse(req.body)
    if (part > parts[skill].length || (focus && (!objective(skill) || !formats[skill].includes(focus))))
      throw new UserError('Parte ou tipo de questão inválido.')
    const settings = store.settings(profileId(req))
    const titles = store
      .list()
      .filter((x) => x.skill === skill)
      .slice(0, 12)
      .map((x) => x.title)
    const material = await generate(complete, settings, skill, part, focus, topic, titles)
    const engine = settings.modules[skill]
    const entry = store.add(
      skill,
      part,
      material,
      [engine.provider, engine.model].filter(Boolean).join(' · '),
    )
    res.json(entry)
  })
  app.get('/api/exercises/:id', async (req, res) => {
    const { entry, material } = store.exercise(req.params.id)
    res.json(await exercise(entry, material))
  })
  app.get('/api/audio/:id', (req, res) => {
    const { entry } = store.exercise(req.params.id)
    const file = speech.path(entry.id)
    if (entry.skill !== 'listening' || !existsSync(file)) throw new UserError('Áudio indisponível.', 404)
    res.sendFile(file)
  })
  app.post('/api/attempts', (req, res) => {
    const profile = profileId(req)
    const data = submission.parse(req.body)
    const { entry, material } = store.exercise(data.exerciseId)
    const target = duration(store.settings(profile), entry) * 60
    const { skill } = entry
    if (objective(skill)) {
      if (data.answers?.length !== material.questions.length) throw new UserError('Verifique as respostas.')
      const { raw, marks, band } = evaluate(skill, material.questions, data.answers)
      res.json(store.record(profile, entry, data.id, data.seconds, target, { marks }, raw, band))
    } else {
      if (skill === 'writing' && !data.essay) throw new UserError('Escreva sua resposta antes de enviar.')
      const wav = skill === 'speaking' ? recording(data.audio) : undefined
      const result = skill === 'writing' ? { essay: data.essay } : {}
      res.json(store.record(profile, entry, data.id, data.seconds, target, result, null, null, wav))
    }
  })
  app.post('/api/attempts/:id/grade', async (req, res) => {
    const { id } = req.params
    const profile = profileId(req)
    const attempt = store.attempt(profile, id)
    if (attempt.band === null && !grading.has(id)) {
      const { entry, material } = store.exercise(attempt.exerciseId)
      const result = store.result(id, profile)
      const wav = entry.skill === 'speaking' ? store.recording(profile, id) : undefined
      const task = assess(complete, store.settings(profile), entry, material, result.essay, wav)
        .then((grade) => store.saveGrade(profile, id, productiveBand(grade.grade), { ...result, ...grade }))
        .finally(() => grading.delete(id))
      grading.set(id, task)
    }
    await grading.get(id)
    res.json(store.attempt(profile, id))
  })
  app.get('/api/attempts/:id', async (req, res) => {
    const profile = profileId(req)
    const attempt = store.attempt(profile, req.params.id)
    const { entry, material } = store.exercise(attempt.exerciseId)
    res.json({
      ...attempt,
      ...store.result(attempt.id, profile),
      exercise: await exercise(entry, material, true),
      audio: entry.skill === 'speaking' ? '/api/recordings/' + profile + '/' + attempt.id : undefined,
    })
  })
  app.get('/api/recordings/:profile/:id', (req, res) => {
    res.type('audio/wav').send(store.recording(req.params.profile, req.params.id))
  })
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota inexistente.' })
  })
  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof UserError) res.status(error.status).json({ error: error.message })
    else if (error instanceof z.ZodError || error.status === 400 || error.status === 413)
      res.status(400).json({ error: 'Os dados enviados são inválidos. Revise os campos e os limites.' })
    else {
      console.error('Falha interna', error.code || error.name)
      res.status(500).json({ error: 'Erro ao processar a solicitação. Tente novamente.' })
    }
  }
  app.use(handleError)
  return app
}
