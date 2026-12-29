import { z } from 'zod'
import { formats, objective, types, points, wordCount } from '../shared/domain.ts'
import type { Skill, Kind, Material, Grade } from '../shared/domain.ts'
import { UserError } from './errors.ts'
import { normalize } from './scoring.ts'

const field = z.string().trim().min(1).max(2200)
const itemSchema = z.object({
  kind: z.enum(Object.keys(types) as [Kind, ...Kind[]]),
  text: field,
  explanation: field,
  answers: z.array(field).min(1).max(20),
  options: z.array(field).min(2).max(20).optional(),
  limit: z.number().int().min(1).max(5).optional(),
  select: z.number().int().min(1).max(4).optional(),
  visual: z.array(z.array(field).min(1).max(12)).min(1).max(16).optional(),
})
const exerciseSchema = z.object({
  title: field.max(140),
  passage: field.max(28000),
  questions: z.array(itemSchema).max(40),
})
export function validateMaterial(value: unknown, skill: Skill, focus?: Kind): Material {
  const result = exerciseSchema.safeParse(value)
  const fail = () => {
    throw new UserError(
      'O exercício veio incompleto ou com gabarito inconsistente. Tente gerar outro ou ajuste o modelo.',
      422,
    )
  }
  if (!result.success) return fail()
  const { questions } = result.data
  if (!objective(skill)) {
    if (questions.length) fail()
    return result.data
  }
  if (!questions.length || points(questions) > 40 || (focus && !questions.some((q) => q.kind === focus)))
    fail()
  const headings = new Set<string>()
  for (const q of questions) {
    if (!formats[skill].includes(q.kind)) fail()
    if (['map', 'diagram', 'flow', 'table'].includes(q.kind) && !q.visual) fail()
    if (q.visual && q.visual.some((row) => row.length !== q.visual![0].length)) fail()
    if (q.kind === 'facts') q.options = ['True', 'False', 'Not Given']
    if (q.kind === 'opinions') q.options = ['Yes', 'No', 'Not Given']
    if (q.kind === 'headings') {
      if (headings.has(normalize(q.answers[0]))) fail()
      headings.add(normalize(q.answers[0]))
    }
    const n = q.select || 1
    if (n > 1 && (q.kind !== 'choice' || !q.options || n >= q.options.length)) fail()
    if (q.options) {
      const options = q.options.map(normalize)
      if (
        new Set(options).size !== options.length ||
        q.answers.length !== n ||
        new Set(q.answers.map(normalize)).size !== n ||
        q.answers.some((a) => !options.includes(normalize(a)))
      )
        fail()
      delete q.limit
    } else {
      if (
        ['choice', 'matching', 'map', 'headings', 'endings', 'information', 'features'].includes(q.kind) ||
        !q.limit ||
        q.answers.some((a) => wordCount(a) > q.limit!)
      )
        fail()
    }
  }
  return result.data
}
const rubric = z.object({
  criteria: z.array(z.object({ score: z.number().int().min(0).max(9), feedback: field })).length(4),
  summary: field,
  next: field,
  transcript: field.max(25000).optional(),
  corrections: z.array(z.object({ original: field, suggestion: field, reason: field })).max(10),
})
export function validateGrade(value: unknown, speaking: boolean): Grade {
  if (speaking && (value as { unusable?: boolean })?.unusable)
    throw new UserError(
      'O modelo não conseguiu identificar fala suficiente para uma avaliação. Verifique a gravação.',
      422,
    )
  const grade = rubric.safeParse(value)
  if (!grade.success || (speaking && !grade.data.transcript))
    throw new UserError(
      'A IA não devolveu uma avaliação completa. Sua resposta está salva. Tente corrigir novamente.',
      422,
    )
  return grade.data
}
