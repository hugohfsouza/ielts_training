import { readFileSync, existsSync } from 'node:fs'
import { join, delimiter } from 'node:path'
import { z } from 'zod'
import { audioProviders, providers, skills } from '../shared/domain.ts'
import type { Settings, Provider, Skill } from '../shared/domain.ts'

export const promptFile = (name: string) =>
  readFileSync(new URL('../prompts/' + name + '.md', import.meta.url), 'utf8').trim()
export const models: Record<Provider, string> = {
  codex: '',
  anthropic: 'claude-sonnet-4-6',
  openai: 'gpt-5-mini',
  gemini: 'gemini-3.8-flash',
  compatible: process.env.AI_MODEL || '',
}
export const audioModels = {
  gemini: models.gemini,
  openai: 'gpt-audio-1.5',
  compatible: process.env.AI_AUDIO_MODEL || '',
}
export const codexBin = process.env.CODEX_BIN || (process.platform === 'win32' ? 'codex.exe' : 'codex')
const hasCodex =
  !!process.env.CODEX_BIN ||
  process.env.PATH?.split(delimiter).some((p) => existsSync(join(p, codexBin))) ||
  false
export const keys: Partial<Record<Provider, string>> = {
  anthropic: process.env.ANTHROPIC_API_KEY,
  openai: process.env.OPENAI_API_KEY,
  gemini: process.env.GEMINI_API_KEY,
  compatible: process.env.AI_API_KEY,
}
export const available = () => ({
  codex: hasCodex,
  anthropic: !!keys.anthropic,
  openai: !!keys.openai,
  gemini: !!keys.gemini,
  compatible: !!process.env.AI_BASE_URL,
})
const initial = (Object.keys(providers) as Provider[]).find((p) => available()[p]) || 'codex'
const speech = audioProviders.find((p) => available()[p] && audioModels[p]) || 'gemini'
const config = (skill: Skill, minutes: number[]) => ({
  minutes,
  provider: initial,
  model: models[initial],
  prompt: promptFile(skill),
  grading: skill === 'speaking' || skill === 'writing' ? promptFile('feedback') : '',
})
export const defaults: Settings = {
  name: process.env.STUDENT_NAME?.slice(0, 48) || 'Estudante',
  goal: 7,
  weekly: 5,
  modules: {
    listening: config('listening', [8, 8, 8, 8]),
    reading: config('reading', [15, 20, 25]),
    writing: config('writing', [20, 40]),
    speaking: config('speaking', [5, 3, 5]),
  },
  evaluator: { provider: speech, model: audioModels[speech] },
}
export const nameSchema = z.string().trim().min(1).max(48)
const engine = z.object({
  provider: z.enum(providersKeys()),
  model: z
    .string()
    .trim()
    .max(140)
    .regex(/^(?:[a-zA-Z0-9][a-zA-Z0-9._:/-]*)?$/),
})
function providersKeys() {
  return Object.keys(providers) as [Provider, ...Provider[]]
}
const moduleSchema = engine.extend({
  minutes: z.array(z.number().int().min(1).max(180)),
  prompt: z.string().trim().min(1).max(6000),
  grading: z.string().trim().max(6000),
})
export const settingsSchema = z
  .object({
    name: nameSchema,
    goal: z.number().min(1).max(9).multipleOf(0.5),
    weekly: z.number().int().min(1).max(7),
    modules: z.record(z.enum(skills), moduleSchema),
    evaluator: engine.extend({ provider: z.enum(audioProviders) }),
  })
  .refine((s) =>
    skills.every((skill) => s.modules[skill].minutes.length === defaults.modules[skill].minutes.length),
  )
