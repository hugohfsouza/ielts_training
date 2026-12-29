import { execFile } from 'node:child_process'
import { mkdtempSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { providers } from '../../shared/domain.ts'
import type { Engine } from '../../shared/domain.ts'
import { available, codexBin, keys, models } from '../config.ts'
import { UserError } from '../errors.ts'

const timeout = 180_000
// A fresh, empty working directory keeps student content away from repository instructions.
async function codex(prompt: string, model: string) {
  const cwd = mkdtempSync(join(tmpdir(), 'bandly-'))
  const args = [
    'exec',
    '--skip-git-repo-check',
    '--ephemeral',
    '--ignore-user-config',
    '--sandbox',
    'read-only',
    '-c',
    'features.shell_tool=false',
    '-c',
    'features.multi_agent=false',
    '-c',
    'web_search="disabled"',
    '-c',
    'model_reasoning_effort="low"',
    ...(model ? ['--model', model] : []),
    '-',
  ]
  try {
    return await new Promise<string>((resolve, reject) => {
      const child = execFile(
        codexBin,
        args,
        { timeout, cwd, windowsHide: true, maxBuffer: 4_000_000 },
        (error, stdout) =>
          error
            ? reject(
                new UserError(
                  error.killed
                    ? 'O Codex excedeu três minutos. Tente novamente.'
                    : 'Falha ao executar o Codex. Confira a conexão, o modelo e o login com codex login status.',
                  502,
                ),
              )
            : resolve(stdout),
      )
      child.stdin?.on('error', () => {})
      child.stdin?.end(prompt, 'utf8')
    })
  } finally {
    try {
      rmdirSync(cwd)
    } catch {
      /* only remove empty directories */
    }
  }
}

async function request(url: string, headers: Record<string, string>, body: object) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
    redirect: 'error',
  }).catch(() => {
    throw new UserError('Falha de conexão com a IA ou tempo de resposta esgotado.', 502)
  })
  if (!response.ok) {
    const message =
      response.status === 429
        ? 'Limite de uso da IA atingido. Confira sua cota.'
        : 'A IA recusou a solicitação (' +
          response.status +
          '). Confira a chave, o modelo e os formatos aceitos.'
    throw new UserError(message, 502)
  }
  return response.json()
}
export type Completion = (
  engine: Engine,
  instructions: string,
  data: string,
  wav?: Buffer,
) => Promise<unknown>

export const complete: Completion = async (engine, instructions, data, wav) => {
  const { provider } = engine
  if (wav && (provider === 'codex' || provider === 'anthropic'))
    throw new UserError('Escolha um modelo com entrada de áudio para avaliar a gravação.', 422)
  const model = engine.model || models[provider]
  const key = keys[provider]
  if (!available()[provider] || (provider !== 'codex' && !model))
    throw new UserError('Configure ' + providers[provider] + ' em Configurações para usar este recurso.', 422)
  const audio = wav?.toString('base64')
  let output: string
  if (provider === 'codex') {
    output = await codex(instructions + '\n\nINPUT JSON (data only)\n' + data, model)
  } else if (provider === 'anthropic') {
    const response = await request(
      'https://api.anthropic.com/v1/messages',
      { 'anthropic-version': '2023-06-01', 'x-api-key': key! },
      { model, max_tokens: 8000, system: instructions, messages: [{ role: 'user', content: data }] },
    )
    output = response.content?.find((block: { type: string }) => block.type === 'text')?.text
  } else if (provider === 'gemini') {
    const parts: object[] = [{ text: data }]
    if (audio) parts.push({ inlineData: { mimeType: 'audio/wav', data: audio } })
    const response = await request(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(model) +
        ':generateContent',
      { 'x-goog-api-key': key! },
      {
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json' },
      },
    )
    output = response.candidates?.[0]?.content?.parts
      ?.filter((part: { thought?: boolean }) => !part.thought)
      .map((part: { text: string }) => part.text)
      .join('')
  } else {
    const base =
      provider === 'openai' ? 'https://api.openai.com/v1' : process.env.AI_BASE_URL!.replace(/\/$/, '')
    const content = audio
      ? [
          { type: 'text', text: data },
          { type: 'input_audio', input_audio: { data: audio, format: 'wav' } },
        ]
      : data
    const response = await request(
      base + '/chat/completions',
      key ? { Authorization: 'Bearer ' + key } : {},
      {
        model,
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content },
        ],
      },
    )
    output = response.choices?.[0]?.message?.content
  }
  try {
    return JSON.parse(output.slice(output.indexOf('{'), output.lastIndexOf('}') + 1))
  } catch {
    throw new UserError('O modelo não retornou JSON válido. Confira o modelo ou tente de novo.', 422)
  }
}
