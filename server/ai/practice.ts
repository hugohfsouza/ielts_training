import { criteria, formats, objective, types, wordCount } from '../../shared/domain.ts'
import type { Entry, Kind, Material, Settings, Skill } from '../../shared/domain.ts'
import { promptFile } from '../config.ts'
import { UserError } from '../errors.ts'
import { validateGrade, validateMaterial } from '../validation.ts'
import type { Completion } from './providers.ts'

export async function generate(
  complete: Completion,
  settings: Settings,
  skill: Skill,
  part: number,
  focus: Kind | undefined,
  topic: string,
  previousTitles: string[],
) {
  const config = settings.modules[skill]
  const allowed = objective(skill) ? formats[skill].map((kind) => [kind, types[kind]]) : []
  const response = await complete(
    config,
    promptFile('generation'),
    JSON.stringify({
      exam: 'IELTS General Training',
      skill,
      part,
      allowedKinds: allowed,
      requiredKind: focus,
      learnerFocus: config.prompt,
      topic,
      previousTitles,
    }),
  )
  const exercise = validateMaterial(response, skill, focus)
  if (
    objective(skill) &&
    (exercise.questions.length < 4 || new Set(exercise.questions.map((q) => q.kind)).size < 2)
  )
    throw new UserError('O modelo não gerou variedade suficiente. Tente novamente.', 422)
  return exercise
}
export async function assess(
  complete: Completion,
  settings: Settings,
  entry: Entry,
  material: Material,
  essay?: string,
  wav?: Buffer,
) {
  const { skill, part } = entry
  if (objective(skill)) throw new UserError('A correção deste exercício é automática.')
  const speaking = skill === 'speaking'
  if (speaking && !wav) throw new UserError('Gravação indisponível.')
  const config = settings.modules[skill]
  const engine = speaking ? settings.evaluator : config
  const instructions = [
    promptFile('assessment'),
    promptFile(skill + '-rubric'),
    'Criteria, in exact order: ' + criteria(skill, part).join(' | '),
  ].join('\n')
  const response = await complete(
    engine,
    instructions,
    JSON.stringify({
      skill,
      part,
      task: material.passage,
      learnerFocus: config.prompt,
      feedbackPreference: config.grading,
      response: essay,
      wordCount: essay ? wordCount(essay) : undefined,
    }),
    wav,
  )
  const grade = validateGrade(response, speaking)
  return { grade, reviewer: [engine.provider, engine.model].filter(Boolean).join(' · ') }
}
