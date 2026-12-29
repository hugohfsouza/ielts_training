import test from 'node:test'
import assert from 'node:assert/strict'
import { bank } from '../content/bank.ts'
import { moduleEstimate, objective, points, wordCount } from '../shared/domain.ts'
import type { Attempt, Item } from '../shared/domain.ts'
import { evaluate, objectiveBand, productiveBand } from '../server/scoring.ts'
import { validateGrade, validateMaterial } from '../server/validation.ts'
import { recording, turns } from '../server/speech.ts'

test('General Training Reading and Listening use different conversion curves', () => {
  for (const [raw, band] of [
    [0, 0],
    [11, 4],
    [16, 5],
    [18, 5.5],
    [23, 6],
    [30, 7],
    [35, 8],
    [39, 9],
  ])
    assert.equal(objectiveBand('listening', raw, 40), band)
  for (const [raw, band] of [
    [0, 0],
    [15, 4],
    [23, 5],
    [30, 6],
    [34, 7],
    [36, 7.5],
    [38, 8],
    [39, 8.5],
    [40, 9],
  ])
    assert.equal(objectiveBand('reading', raw, 40), band)
  assert.equal(objectiveBand('reading', 6, 8), 6)
  assert.equal(objectiveBand('listening', 6, 8), 7)
  for (const skill of ['reading', 'listening'] as const) {
    for (let n = 1; n <= 40; n++) assert.ok(objectiveBand(skill, n, 40) >= objectiveBand(skill, n - 1, 40))
  }
})
test('Every starter exercise has a valid contract, with recoverable full marks', () => {
  for (const entry of bank) {
    const material = validateMaterial(entry, entry.skill)
    if (!objective(entry.skill)) continue
    const result = evaluate(
      entry.skill,
      material.questions,
      entry.questions.map((q) => (q.select ? q.answers : q.answers[0])),
    )
    assert.equal(result.raw, points(entry.questions))
    assert.equal(result.band, 9)
  }
})
test('Spelling, alternatives, hyphens, limits and partial marks', () => {
  assert.equal(wordCount('  check-in    17  '), 2)
  const questions: Item[] = [
    { kind: 'short', text: '1', answers: ['twelve', '12'], limit: 1, explanation: '...' },
    { kind: 'short', text: '2', answers: ['hall'], limit: 1, explanation: '...' },
    {
      kind: 'choice',
      text: '3',
      options: ['A', 'B', 'C', 'D'],
      select: 2,
      answers: ['A', 'C'],
      explanation: '...',
    },
  ]
  assert.equal(evaluate('reading', questions, [' Twelve ', 'hall', ['c', 'A']]).raw, 4)
  const partial = evaluate('reading', questions, ['12', 'the hall', ['A', 'B']])
  assert.equal(partial.raw, 2)
  assert.ok(partial.marks[1].exceeded)
  assert.equal(evaluate('reading', questions, ['twelv', '', ['A', 'A']]).raw, 1)
  assert.equal(evaluate('reading', questions, ['twelv', '', ['A', 'B', 'C']]).raw, 0)
})
test('Reject unusable materials and incomplete assessments', () => {
  const q = bank[0].questions[0]
  const entry = { ...bank[0], questions: [{ ...q, answers: ['unknown'] }] }
  assert.throws(() => validateMaterial(entry, 'listening'))
  assert.throws(() => validateMaterial(bank[0], 'listening', 'map'))
  assert.throws(() => validateMaterial(bank[1], 'listening'))
  assert.throws(() => validateGrade({ unusable: true }, true))
  const grade = {
    criteria: [6, 7, 6, 6].map((score) => ({ score, feedback: 'Example' })),
    summary: 'Solid.',
    next: 'Repeat.',
    corrections: [],
  }
  assert.equal(productiveBand(validateGrade(grade, false)), 6.5)
  assert.throws(() => validateGrade(grade, true))
  assert.throws(() => validateGrade({ ...grade, criteria: grade.criteria.slice(0, 3) }, false))
  assert.throws(() =>
    validateGrade({ ...grade, criteria: grade.criteria.map((c) => ({ ...c, score: 11 })) }, false),
  )
})
test('Rolling estimates ignore ungraded attempts and keep Task 2 twice as important', () => {
  const a = (part: number, band: number | null) => ({ skill: 'writing', part, band }) as Attempt
  assert.equal(moduleEstimate([a(2, null)], 'writing'), null)
  assert.equal(moduleEstimate([a(1, 6), a(2, 9), a(1, 6), a(2, null)], 'writing'), 8)
  assert.equal(moduleEstimate([a(1, 6), a(1, 7)], 'writing'), 6.5)
  assert.equal(moduleEstimate([...Array(5).fill(a(1, 7)), a(1, 1)], 'writing'), 7)
})
test('Audio turns keep speakers consistent and reject malformed recordings', () => {
  assert.deepEqual(
    turns('A: Hello\nB: Hi\nA: Yes').map((x) => x.speaker),
    [0, 1, 0],
  )
  assert.throws(() => recording('abc'))
})
