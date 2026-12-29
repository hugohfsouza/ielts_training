import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, readdirSync, unlinkSync, rmdirSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { application } from '../server/app.ts'
import { Store } from '../server/database.ts'
import { Speech } from '../server/speech.ts'
import { bank } from '../content/bank.ts'
import type { Completion } from '../server/ai/providers.ts'

function wav() {
  const buffer = Buffer.alloc(32044)
  buffer.write('RIFF')
  buffer.writeUInt32LE(32036, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(16000, 24)
  buffer.writeUInt32LE(32000, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(32000, 40)
  return buffer
}
test('A complete study session, including provider failure, retry, profile separation and restart', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'bandly-test-'))
  const dbPath = join(dir, 'test.sqlite')
  const store = new Store(dbPath)
  process.env.TTS_BROWSER = '1'
  delete process.env.TTS_URL
  let requests = 0
  const complete: Completion = async (engine, instructions, raw, audio) => {
    const data = JSON.parse(raw)
    requests++
    if (data.skill === 'reading') {
      assert.equal(data.learnerFocus, 'My test focus')
      assert.equal(data.requiredKind, 'facts')
      assert.equal(engine.provider, 'anthropic')
      assert.equal(engine.model, 'test-model')
      assert.ok(instructions.includes('General Training'))
      return { ...bank[1], title: 'Example generated material' }
    }
    if (data.skill === 'writing') {
      assert.equal(data.feedbackPreference, 'Explain my use of tenses')
      assert.ok(instructions.includes('Task Achievement'))
      assert.ok(data.response.includes('neighbour'))
      if (requests === 2) return { criteria: [] }
    } else {
      assert.ok(instructions.includes('Pronunciation'))
      assert.equal(engine.provider, 'gemini')
      assert.deepEqual(audio, wav())
    }
    return {
      criteria: [7, 7, 6, 6].map((score) => ({ score, feedback: 'Sample feedback' })),
      summary: 'Summary',
      next: 'Practise',
      corrections: [],
      transcript: audio ? 'I took a train.' : undefined,
    }
  }
  const server = application(store, new Speech(dir), complete).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/'
  t.after(() => {
    server.close()
    if (store.db.isOpen) store.db.close()
    for (const file of readdirSync(dir)) if (file.startsWith('test.sqlite')) unlinkSync(join(dir, file))
    rmdirSync(join(dir, 'listening'))
    rmdirSync(dir)
  })
  let profile = 'default'
  async function call(path: string, body?: unknown, status = 200) {
    const res = await fetch(base + path, {
      method: path === 'settings' ? 'PUT' : body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Profile': profile },
      body: body ? JSON.stringify(body) : undefined,
    })
    const json = await res.json()
    assert.equal(res.status, status, JSON.stringify(json).slice(0, 500))
    return json
  }
  const home = await call('home')
  assert.equal(home.attempts.length, 0)
  const settings = home.settings
  Object.assign(settings.modules.reading, {
    provider: 'anthropic',
    model: 'test-model',
    prompt: 'My test focus',
    minutes: [3, 20, 25],
  })
  settings.modules.writing.grading = 'Explain my use of tenses'
  settings.evaluator = { provider: 'gemini', model: 'audio-model' }
  await call('settings', { settings, keys: { gemini: 'session-secret' } })
  assert.ok(!JSON.stringify(await call('home')).includes('session-secret'))
  await call('settings', { settings: { ...settings, weekly: 9 } }, 400)
  await call('generate', { skill: 'reading', part: 8 }, 400)
  await call('generate', { skill: 'reading', part: 1, focus: 'map' }, 400)
  const generated = await call('generate', { skill: 'reading', part: 1, focus: 'facts' })
  const exercise = await call('exercises/' + generated.id)
  assert.equal(exercise.title, 'Example generated material')
  assert.ok(exercise.questions.every((q: object) => !('answers' in q) && !('explanation' in q)))
  const attempt = {
    id: randomUUID(),
    exerciseId: generated.id,
    seconds: 190,
    answers: ['D', 'C', 'False', 'True', 'Not Given', '12', '', ''],
  }
  const result = await call('attempts', attempt)
  assert.equal(result.target, 180)
  assert.equal(result.raw, 6)
  assert.equal(result.band, 6)
  await call('attempts', attempt)
  assert.equal((await call('home')).attempts.length, 1)
  const stats = (await call('home')).breakdown.reading
  assert.equal(stats[0].kind, 'sentence')
  assert.equal(stats[0].value, 0)
  assert.equal(stats[0].total, 1)
  assert.equal((await call('attempts/' + attempt.id)).marks.length, 8)
  const listen = await call('exercises/london')
  assert.equal(listen.passage, '')
  const listening = await call('attempts', {
    id: randomUUID(),
    exerciseId: 'london',
    seconds: 44,
    answers: bank[0].questions.map((q) => q.answers[0]),
  })
  assert.equal(listening.band, 9)
  assert.ok((await call('attempts/' + listening.id)).exercise.passage.includes('Thames'))
  const letter = await call('attempts', {
    id: randomUUID(),
    exerciseId: 'neighbour',
    seconds: 730,
    essay: 'Dear neighbour, thank you.',
  })
  assert.equal(letter.band, null)
  await call('attempts/' + letter.id + '/grade', {}, 422)
  assert.equal((await call('attempts/' + letter.id)).essay, 'Dear neighbour, thank you.')
  const corrected = await call('attempts/' + letter.id + '/grade', {})
  assert.equal(corrected.band, 6.5)
  await call('attempts/' + letter.id + '/grade', {})
  assert.equal(requests, 3)
  const speech = await call('attempts', {
    id: randomUUID(),
    exerciseId: 'journey',
    seconds: 60,
    audio: wav().toString('base64'),
  })
  await call('attempts/' + speech.id + '/grade', {})
  const spoken = await call('attempts/' + speech.id)
  assert.equal(spoken.grade.transcript, 'I took a train.')
  const blob = await fetch(base + 'recordings/default/' + speech.id)
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), wav())
  profile = (await call('profiles', { name: 'Marie' })).id
  const other = await call('home')
  assert.equal(other.attempts.length, 0)
  assert.equal(other.breakdown.reading.length, 0)
  assert.equal(other.bank[0].id, generated.id)
  assert.notEqual(other.settings.modules.reading.prompt, 'My test focus')
  await call('attempts/' + attempt.id, undefined, 404)
  await call('attempts/' + letter.id + '/grade', {}, 404)
  await call('recordings/' + profile + '/' + speech.id, undefined, 404)
  const bad = await fetch(base + 'home', { headers: { Origin: 'https://other.example' } })
  assert.equal(bad.status, 403)
  store.db.close()
  const restored = new Store(dbPath)
  assert.equal(restored.history('default').length, 4)
  assert.equal(restored.list().length, bank.length + 1)
  assert.equal(restored.settings('default').modules.reading.minutes[0], 3)
  restored.db.close()
})
