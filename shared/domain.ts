export const skills = ['listening', 'reading', 'writing', 'speaking'] as const
export type Skill = (typeof skills)[number]
export type Objective = 'reading' | 'listening'
export const labels = {
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
}
export const parts = {
  listening: ['Conversa cotidiana', 'Apresentação ao público', 'Discussão acadêmica', 'Palestra acadêmica'],
  reading: ['Vida cotidiana', 'Ambiente de trabalho', 'Texto de interesse geral'],
  writing: ['Carta', 'Redação'],
  speaking: ['Entrevista', 'Relato individual', 'Discussão'],
}
export const partName = (skill: Skill, part: number) =>
  (skill === 'writing' ? 'Task ' : skill === 'reading' ? 'Seção ' : 'Parte ') + part

export const types = {
  choice: 'Multiple choice',
  facts: 'True / False / Not Given',
  opinions: 'Yes / No / Not Given',
  information: 'Matching information',
  headings: 'Matching headings',
  features: 'Matching features',
  endings: 'Matching sentence endings',
  sentence: 'Sentence completion',
  notes: 'Note completion',
  summary: 'Summary completion',
  table: 'Table completion',
  flow: 'Flow-chart completion',
  diagram: 'Diagram labelling',
  short: 'Short answer',
  matching: 'Matching',
  map: 'Plan / map labelling',
  form: 'Form completion',
}
export type Kind = keyof typeof types
export const formats: Record<Objective, Kind[]> = {
  listening: [
    'choice',
    'matching',
    'map',
    'diagram',
    'form',
    'notes',
    'table',
    'flow',
    'summary',
    'sentence',
    'short',
  ],
  reading: [
    'choice',
    'facts',
    'opinions',
    'information',
    'headings',
    'features',
    'endings',
    'sentence',
    'summary',
    'notes',
    'table',
    'flow',
    'diagram',
    'short',
  ],
}
export const criteria = (skill: 'speaking' | 'writing', part: number) =>
  skill === 'speaking'
    ? ['Fluency and Coherence', 'Lexical Resource', 'Grammatical Range and Accuracy', 'Pronunciation']
    : [
        part === 1 ? 'Task Achievement' : 'Task Response',
        'Coherence and Cohesion',
        'Lexical Resource',
        'Grammatical Range and Accuracy',
      ]

export const providers = {
  codex: 'Codex CLI',
  anthropic: 'Claude · Anthropic',
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  compatible: 'API compatível com OpenAI',
}
export type Provider = keyof typeof providers
export const audioProviders = ['gemini', 'openai', 'compatible'] as const
export type Engine = { provider: Provider; model: string }
export type Config = Engine & { minutes: number[]; prompt: string; grading: string }
export type Settings = {
  name: string
  goal: number
  weekly: number
  modules: Record<Skill, Config>
  evaluator: Engine
}
export type Prompt = {
  kind: Kind
  text: string
  options?: string[]
  limit?: number
  visual?: string[][]
  select?: number
}
export type Item = Prompt & { answers: string[]; explanation: string }
export type Material = {
  title: string
  passage: string
  questions: Item[]
}
export type Entry = {
  id: string
  skill: Skill
  part: number
  title: string
  points: number
  source: string
  created: number
}
export type Exercise = Entry & {
  passage: string
  questions: Prompt[]
  speech?: string
  audio?: string
}
export type Answer = string | string[]
export type Mark = {
  text: string
  kind: Kind
  given: Answer
  correct: string[]
  explanation: string
  points: number
  total: number
  exceeded: boolean
}
export type Grade = {
  criteria: { score: number; feedback: string }[]
  summary: string
  next: string
  corrections: { original: string; suggestion: string; reason: string }[]
  transcript?: string
}
export type Attempt = {
  id: string
  exerciseId: string
  skill: Skill
  part: number
  title: string
  date: number
  seconds: number
  target: number
  band: number | null
  raw: number | null
  total: number
}
export type Review = Attempt & {
  exercise: Exercise
  marks?: Mark[]
  grade?: Grade
  essay?: string
  audio?: string
  reviewer?: string
}
export type Focus = { part: number; kind?: Kind; criterion?: string }
export type Breakdown = Focus & { label: string; value: number; total: number }
export type AppData = {
  profiles: { id: string; name: string }[]
  profile: string
  settings: Settings
  available: Record<Provider, boolean>
  defaults: Settings
  models: Record<Provider, string>
  audioModels: Partial<Record<Provider, string>>
  bank: Entry[]
  attempts: Attempt[]
  breakdown: Record<Skill, Breakdown[]>
}
export const objective = (skill: Skill): skill is Objective => skill === 'reading' || skill === 'listening'
export const wordCount = (text: string) => text.trim().split(/\s+/u).filter(Boolean).length
export const duration = (cfg: Settings, entry: Pick<Entry, 'skill' | 'part'>) =>
  cfg.modules[entry.skill].minutes[entry.part - 1]
export const points = (items: Prompt[]) => items.reduce((sum, item) => sum + (item.select || 1), 0)
export function moduleEstimate(attempts: Attempt[], skill: Skill) {
  const scored = attempts.filter((a) => a.skill === skill && a.band !== null)
  const mean = (items: Attempt[]) => items.reduce((sum, a) => sum + a.band!, 0) / items.length
  if (!scored.length) return null
  let average = mean(scored.slice(0, 5))
  if (skill === 'writing') {
    const letters = scored.filter((a) => a.part === 1).slice(0, 5)
    const essays = scored.filter((a) => a.part === 2).slice(0, 5)
    if (letters.length && essays.length) average = (mean(letters) + 2 * mean(essays)) / 3
  }
  return halfBand(average)
}
export const halfBand = (n: number) => Math.round(n * 2) / 2
