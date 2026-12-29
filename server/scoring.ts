import { halfBand, wordCount } from '../shared/domain.ts'
import type { Answer, Grade, Item, Mark, Objective } from '../shared/domain.ts'

// Working thresholds, not a guarantee for a particular test form. See docs/ielts.md.
const cutoffs: Record<Objective, number[]> = {
  listening: [0, 1, 2, 3, 4, 6, 8, 11, 13, 16, 18, 23, 26, 30, 32, 35, 37, 39],
  reading: [0, 1, 2, 3, 5, 7, 9, 12, 15, 19, 23, 27, 30, 32, 34, 36, 37, 39, 40],
}

export function objectiveBand(skill: Objective, raw: number, total: number) {
  if (!raw || !total) return 0
  const scaled = Math.max(1, Math.round((raw * 40) / total))
  const index = cutoffs[skill].findLastIndex((min) => scaled >= min)
  return skill === 'listening' ? (index + 1) / 2 : index / 2
}
export const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/[‐‑]/g, '-').replace(/\s+/g, ' ')

export function evaluate(skill: Objective, questions: Item[], answers: Answer[]) {
  const marks = questions.map((item, i): Mark => {
    const { text, kind, answers: correct, explanation, limit, select } = item
    const given = answers[i] ?? ''
    const keys = correct.map(normalize)
    const exceeded = !!limit && typeof given === 'string' && wordCount(given) > limit
    let points = 0
    if (select && select > 1) {
      if (Array.isArray(given) && given.length <= select) {
        points = [...new Set(given.map(normalize))].filter((x) => keys.includes(x)).length
      }
    } else if (typeof given === 'string' && !exceeded && keys.includes(normalize(given))) {
      points = 1
    }
    return { text, kind, given, correct, explanation, points, total: select || 1, exceeded }
  })
  const raw = marks.reduce((sum, v) => sum + v.points, 0)
  const total = marks.reduce((sum, v) => sum + v.total, 0)
  return { marks, raw, total, band: objectiveBand(skill, raw, total) }
}
export function productiveBand(grade: Grade) {
  return halfBand(grade.criteria.reduce((sum, c) => sum + c.score, 0) / 4)
}
