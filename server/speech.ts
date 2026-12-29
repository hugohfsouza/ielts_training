import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { existsSync, mkdirSync } from 'node:fs'
import { rename, stat, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { UserError } from './errors.ts'

export function turns(passage: string) {
  const names = new Set<string>()
  return passage
    .split(/\n+/)
    .filter((s) => s.trim())
    .map((text) => {
      const match = text.match(/^([\p{L} .'-]{1,30}):\s+/u)
      if (!match) return { speaker: 0, text }
      names.add(match[1])
      return { speaker: [...names].indexOf(match[1]), text: text.slice(match[0].length) }
    })
}
function windowsVoice(file: string, passage: string) {
  return new Promise<void>((done, fail) => {
    const script = fileURLToPath(new URL('speech.ps1', import.meta.url))
    const child = execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-File', script, '-OutputFile', file],
      { timeout: 55000, windowsHide: true },
      (err) => (err ? fail(err) : done()),
    )
    child.stdin?.on('error', () => {})
    child.stdin?.end(Buffer.from(JSON.stringify(turns(passage))).toString('base64'))
  })
}
async function remoteVoice(file: string, passage: string) {
  const chunks = []
  const voices = (process.env.TTS_VOICES || 'alloy,echo').split(',')
  for (const { text, speaker } of turns(passage)) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (process.env.TTS_API_KEY) headers.Authorization = 'Bearer ' + process.env.TTS_API_KEY
    const response = await fetch(process.env.TTS_URL!, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model: process.env.TTS_MODEL,
        input: text,
        voice: voices[speaker % voices.length],
        response_format: 'mp3',
      }),
    })
    if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) throw new Error('TTS')
    chunks.push(Buffer.from(await response.arrayBuffer()))
  }
  await writeFile(file, Buffer.concat(chunks))
}

export class Speech {
  dir: string
  running = new Map<string, Promise<string | undefined>>()
  constructor(dir: string) {
    this.dir = resolve(dir, 'listening')
    mkdirSync(this.dir, { recursive: true })
  }
  path(id: string) {
    return resolve(this.dir, id + (process.env.TTS_URL ? '.mp3' : '.wav'))
  }
  async prepare(id: string, passage: string) {
    if (!this.running.has(id)) {
      this.running.set(
        id,
        this.render(id, passage).finally(() => this.running.delete(id)),
      )
    }
    return this.running.get(id)!
  }
  private async render(id: string, passage: string) {
    const path = this.path(id)
    const url = '/api/audio/' + id
    if (existsSync(path)) return url
    if (!process.env.TTS_URL && (process.platform !== 'win32' || process.env.TTS_BROWSER === '1')) return
    const temp = path + '.' + randomUUID()
    try {
      if (process.env.TTS_URL) await remoteVoice(temp, passage)
      else await windowsVoice(temp, passage)
      if ((await stat(temp)).size < 1024) throw new Error('Empty audio')
      await rename(temp, path)
      return url
    } catch {
      await unlink(temp).catch(() => {})
      // The web client can still synthesize the script if the local voice is unavailable.
      return
    }
  }
}

export function recording(base64?: string) {
  const data = Buffer.from(base64 || '', 'base64')
  if (
    data.length < 16044 ||
    data.length > 19200044 ||
    data.toString('ascii', 0, 4) !== 'RIFF' ||
    data.toString('ascii', 8, 16) !== 'WAVEfmt ' ||
    data.readUInt16LE(20) !== 1 ||
    data.readUInt16LE(22) !== 1 ||
    data.readUInt32LE(24) !== 16000 ||
    data.readUInt16LE(34) !== 16 ||
    data.toString('ascii', 36, 40) !== 'data' ||
    data.readUInt32LE(40) !== data.length - 44
  )
    throw new UserError('Grave entre meio segundo e dez minutos de áudio em formato WAV.')
  return data
}
