// Production bundle, isolated SQLite store and test-only AI responses. No API keys needed.
import { chromium } from 'playwright'
import express from 'express'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import assert from 'node:assert/strict'
import { mkdirSync, existsSync } from 'node:fs'
import { application } from '../server/app.ts'
import { Speech } from '../server/speech.ts'
import { Store } from '../server/database.ts'
import { keys } from '../server/config.ts'
import { bank } from '../content/bank.ts'

process.env.TTS_BROWSER = '1'
delete process.env.TTS_URL
keys.gemini = 'test-key'
const db = new Store(':memory:')
const settings = db.settings('default')
settings.evaluator = { provider: 'gemini', model: 'test' }
settings.modules.writing.provider = 'gemini'
db.save(settings, 'default')
const app = application(db, new Speech('data'), async (_engine, instructions, input, wav) => {
  if (instructions.includes('New material')) return { ...bank[1], title: 'Test community classes' }
  const { skill } = JSON.parse(input)
  if (skill === 'speaking') assert.ok(wav && wav.length > 16044)
  return {
    criteria: [6, 7, 7, 6].map((score) => ({ score, feedback: 'Example feedback' })),
    summary: 'Summary',
    next: 'Next practice',
    corrections: [],
    transcript: wav ? 'I travelled to the coast.' : undefined,
  }
})
app.use(express.static('web/dist'))
const http = app.listen(0, '127.0.0.1')
await once(http, 'listening')
const url = 'http://127.0.0.1:' + (http.address() as AddressInfo).port
const errors: string[] = []
const browser = await chromium
  .launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  })
  .catch((error) => {
    http.close()
    throw error
  })
const page = await browser.newPage({ viewport: { width: 1376, height: 860 } })
page.setDefaultTimeout(8000)
page.on('pageerror', (e) => errors.push(e.message))
const open = async (route: string, waitFor: string) => {
  await page.goto(url + '/#/' + route)
  await page.waitForSelector(waitFor)
}
const text = (value: string) => page.getByText(value, { exact: true })
const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
const capture = async (name: string) => {
  if (process.env.SCREENSHOTS) {
    mkdirSync('.test-output', { recursive: true })
    await page.screenshot({ path: '.test-output/' + name + '.png', animations: 'disabled' })
  }
}
try {
  await open('', 'h1')
  await click('Iniciar treino')
  await page.waitForSelector('.question')
  assert.equal(await page.locator('.passage').count(), 0)
  if (existsSync('data/listening/london.wav')) {
    await click('Ouvir áudio')
    await page.waitForFunction(() => document.querySelector('audio')!.currentTime > 0.1)
    await click('Pausar áudio')
  }
  await text('Working life on the river').click()
  await page.locator('input[aria-label="Answer 3"]').fill('badge')
  await page.reload()
  await page.waitForSelector('.question')
  assert.equal(await page.locator('input[aria-label="Answer 3"]').inputValue(), 'badge')
  await click('Marcar como feito')
  await click('Enviar assim mesmo')
  await page.waitForSelector('.marked')
  assert.equal(await page.locator('.marked').count(), 10)
  assert.match(await page.locator('.passage').innerText(), /Thames/)
  assert.equal(db.history('default')[0].raw, 2)
  await capture('correction')
  console.log('Listening passed')

  await open('configuracoes/reading', 'form.settings')
  await page.locator('.times input').first().fill('2')
  await page.locator('textarea').first().fill('Focus on transport notices.')
  await page.getByRole('button', { name: 'Salvar alterações' }).first().click()
  await page.waitForSelector('.toast')
  assert.equal(db.settings('default').modules.reading.minutes[0], 2)
  await open('reading', '.graph')
  await click('Novo exercício')
  await click('Gerar com IA')
  await page.waitForSelector('.question')
  await text('Test community classes').waitFor()
  assert.match(await page.locator('.clock').innerText(), /02:00|01:59/)
  // Advance the saved start time to cover overrun without waiting two minutes.
  await page.evaluate(() => {
    const key = Object.keys(sessionStorage).find((k) => k.startsWith('bandly.default.'))!
    const value = JSON.parse(sessionStorage.getItem(key)!)
    value.started -= 130000
    sessionStorage.setItem(key, JSON.stringify(value))
  })
  await page.reload()
  await page.waitForSelector('.clock.late')
  for (const [i, a] of [
    'D',
    'C',
    'False',
    'True',
    'Not Given',
    'twelve',
    'replacement parts',
    'False',
  ].entries()) {
    const question = page.locator('.question').nth(i)
    if (i === 5 || i === 6) await question.locator('input').fill(a)
    else await question.getByText(a, { exact: true }).click()
  }
  await click('Marcar como feito')
  await text('Tempo excedido').waitFor()
  assert.equal(db.history('default')[0].band, 9)
  console.log('Reading, settings and generation passed')

  await open('praticar/neighbour', 'textarea')
  await page.fill('textarea', 'Dear Alex, I am very grateful to you. '.repeat(22))
  await click('Enviar resposta')
  await page.waitForSelector('.criterion')
  assert.equal(db.history('default')[0].band, 6.5)
  assert.equal(await page.locator('.criterion').count(), 4)
  console.log('Writing passed')

  await open('praticar/journey', '.recorder')
  await click('Iniciar gravação')
  await page.waitForSelector('.recording')
  await page.waitForTimeout(1350)
  await click('Parar gravação')
  await page.waitForSelector('.recorder audio')
  await click('Enviar resposta')
  await page.waitForSelector('.criterion')
  await text('Pronunciation').waitFor()
  await page.waitForFunction(() => document.querySelector('audio')!.duration > 0)
  await capture('speech')
  assert.equal(db.history('default')[0].skill, 'speaking')
  console.log('Speaking passed')

  await open('historico', '.line-item')
  assert.equal(await page.locator('.line-item').count(), 4)
  await page.fill('input[type="search"]', 'journey')
  assert.equal(await page.locator('.line-item').count(), 1)
  await open('speaking', '.graph-box')
  await capture('scored')
  await page.locator('.breakdown button').first().click()
  const suggestion = await page.locator('dialog input').inputValue()
  assert.match(suggestion, /Fluency and Coherence/)
  await page.keyboard.press('Escape')
  await open('', '.week')
  await capture('after')
  await open('praticar/research', 'input[type=checkbox]')
  await text('Road safety').click()
  await text('Storage facilities').click()
  assert.equal(await page.locator('input[type=checkbox]:disabled').count(), 3)
  await click('Marcar como feito')
  await click('Enviar assim mesmo')
  await page.waitForSelector('.marked')
  assert.equal(db.history('default')[0].raw, 2)
  await open('praticar/dew', '.visual')
  assert.equal(await page.locator('table').count(), 2)
  await click('Marcar como feito')
  await click('Enviar assim mesmo')
  await page.waitForSelector('.marked')
  assert.equal(await page.locator('.marked table').count(), 2)
  console.log('Multiple answers, table and diagram passed')
  for (const width of [360, 390, 768]) {
    await page.setViewportSize({ width, height: 820 })
    for (const [route, selector] of [
      ['', '.week'],
      ['banco', '.lines'],
      ['configuracoes', '.settings'],
      ['praticar/courses', '.question'],
      ['speaking', '.graph-box'],
    ]) {
      await open(route, selector)
      await page.evaluate(() => document.fonts.ready)
      assert.ok(
        await page.evaluate(() => document.body.scrollWidth <= window.innerWidth),
        route + ' overflow ' + width,
      )
    }
  }
  assert.deepEqual(errors, [])
  console.log('History, progress and responsive layout passed')
} finally {
  await browser.close()
  http.close()
  db.db.close()
}
