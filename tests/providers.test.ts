import test from 'node:test'
import assert from 'node:assert/strict'
import { complete } from '../server/ai/providers.ts'
import { keys } from '../server/config.ts'
import { UserError } from '../server/errors.ts'

test('Provider adapters send the chosen model and isolate credentials. Audio reaches the evaluator.', async (t) => {
  process.env.AI_BASE_URL = 'http://127.0.0.1:11300/v1/'
  keys.gemini = 'key-for-gemini'
  keys.anthropic = 'key-for-claude'
  keys.openai = 'key-for-openai'
  keys.compatible = 'key-for-other'
  const wav = Buffer.from('test recording')
  const encoded = wav.toString('base64')
  const content = 'Test output\n{"result":"ok"}'
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push(url)
    const body = JSON.parse(String(init.body))
    const headers = new Headers(init.headers)
    assert.equal(init.method, 'POST')
    if (url.includes('googleapis')) {
      assert.ok(url.endsWith('/models/test-gemini:generateContent'))
      assert.equal(body.systemInstruction.parts[0].text, 'system')
      assert.equal(body.contents[0].parts[1].inlineData.data, encoded)
      assert.equal(headers.get('x-goog-api-key'), keys.gemini)
      return Response.json({ candidates: [{ content: { parts: [{ text: content }] } }] })
    }
    assert.equal(body.model, 'test-model')
    if (url.includes('anthropic')) {
      assert.equal(body.messages[0].content, 'exercise')
      assert.equal(headers.get('x-api-key'), keys.anthropic)
      assert.equal(body.system, 'system')
      return Response.json({ content: [{ type: 'text', text: content }] })
    }
    assert.equal(body.messages[0].content, 'system')
    const compatible = url.includes('127.0.0.1')
    assert.equal(headers.get('Authorization'), 'Bearer ' + (compatible ? keys.compatible : keys.openai))
    assert.equal(body.messages[1].content[1].input_audio.data, encoded)
    assert.ok(url.endsWith('/v1/chat/completions'))
    return Response.json({ choices: [{ message: { content } }] })
  })
  for (const provider of ['gemini', 'anthropic', 'openai', 'compatible'] as const) {
    const result = await complete(
      { provider, model: provider === 'gemini' ? 'test-gemini' : 'test-model' },
      'system',
      'exercise',
      provider === 'anthropic' ? undefined : wav,
    )
    assert.deepEqual(result, { result: 'ok' })
  }
  assert.equal(calls.length, 4)
})
test('Provider refuses to downgrade an audio evaluation to text only', async () => {
  await assert.rejects(
    complete({ provider: 'codex', model: '' }, 'system', 'exercise', Buffer.from('abc')),
    UserError,
  )
})
test('Secrets and provider output are never copied to UI errors', async (t) => {
  keys.openai = 'opaque-key'
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: 'external-private-text' }, { status: 401 }),
  )
  await assert.rejects(
    complete({ provider: 'openai', model: 'test-model' }, 'system', 'exercise'),
    (error: Error) => {
      assert.ok(error instanceof UserError)
      assert.doesNotMatch(error.message, /opaque-key|external-private-text/)
      return true
    },
  )
})
