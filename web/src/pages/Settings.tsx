import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Check,
  ArrowRight,
  Sparkles,
  Settings2,
  KeyRound,
  RotateCcw,
  LoaderCircle,
  Clock3,
  Bot,
  LibraryBig,
} from 'lucide-react'
import {
  labels,
  parts,
  partName,
  objective,
  providers,
  skills,
  formats,
  types,
  audioProviders,
} from '../../../shared/domain'
import type { Skill, Entry, Provider, Engine, Focus, Settings as Preferences } from '../../../shared/domain'
import { useApp, icons, message, api, ErrorNote, Modal, go, score } from '../lib'

type Close = { close: () => void }
function Skills({ skill, change }: { skill: Skill; change: (s: Skill) => void }) {
  return (
    <div className="tabs">
      {skills.map((s) => {
        const Glyph = icons[s]
        return (
          <button key={s} type="button" className={s === skill ? 'selected' : ''} onClick={() => change(s)}>
            <Glyph size={17} />
            {labels[s]}
          </button>
        )
      })}
    </div>
  )
}
export function CreateExercise({ selected, preset, close }: { selected?: Skill; preset?: Focus } & Close) {
  const { data, refresh, start } = useApp()
  const [skill, setSkill] = useState<Skill>(selected || 'listening')
  const [part, setPart] = useState(preset?.part || (skill === 'listening' || skill === 'speaking' ? 2 : 1))
  const [focus, setFocus] = useState<string>(preset?.kind || '')
  const [topic, setTopic] = useState(preset?.criterion ? 'Quero praticar ' + preset.criterion + '.' : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const config = data.settings.modules[skill]
  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const entry = await api<Entry>('generate', { skill, part, focus: focus || undefined, topic })
      await refresh()
      close()
      start(entry)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Novo exercício" close={close} locked={busy} wide>
      <form onSubmit={submit} className="stack">
        <fieldset className="stack" disabled={busy}>
          <Skills
            skill={skill}
            change={(s) => {
              setSkill(s)
              setPart(s === 'listening' || s === 'speaking' ? 2 : 1)
              setFocus('')
              setError('')
            }}
          />
          <label>
            Parte da prova
            <select value={part} onChange={(e) => setPart(+e.target.value)}>
              {parts[skill].map((p, i) => (
                <option value={i + 1} key={p}>
                  {partName(skill, i + 1)} · {p}
                </option>
              ))}
            </select>
          </label>
          {objective(skill) && (
            <label>
              Tipo de questão para treinar
              <select value={focus} onChange={(e) => setFocus(e.target.value)}>
                <option value="">Variar os formatos</option>
                {formats[skill].map((k) => (
                  <option key={k} value={k}>
                    {types[k]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Tema ou foco extra (opcional)
            <input
              placeholder="Ex.: transporte público em Londres"
              value={topic}
              maxLength={500}
              onChange={(e) => setTopic(e.target.value)}
            />
          </label>
        </fieldset>
        <div className="row wrap note">
          <span className="row">
            <Clock3 size={16} />
            {config.minutes[part - 1]} min
          </span>
          <span className="row">
            <Bot size={17} />
            {providers[config.provider]}
            {config.model && ' · ' + config.model}
          </span>
          {!busy && (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                close()
                go('configuracoes/' + skill)
              }}
            >
              Configurar
            </button>
          )}
        </div>
        {skill === 'speaking' && !data.available[data.settings.evaluator.provider] && (
          <small>
            Configure um avaliador de áudio em Speaking para receber uma nota. Você já pode gravar e salvar.
          </small>
        )}
        <ErrorNote error={error} />
        {busy && (
          <p className="muted" role="status">
            Criando o exercício e verificando o formato. O tempo só começa ao abrir o treino.
          </p>
        )}
        <div className="row between wrap">
          <button
            type="button"
            className="text-link"
            disabled={busy}
            onClick={() => {
              close()
              go('banco/' + skill)
            }}
          >
            <LibraryBig size={17} />
            Usar banco
          </button>
          <button className="primary" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle size={18} className="spin" />
                Gerando…
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Gerar com IA
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  )
}
function GoalFields({ value, change }: { value: Preferences; change: (v: Preferences) => void }) {
  return (
    <div className="form-grid">
      <label>
        Meta de nota
        <select value={value.goal} onChange={(e) => change({ ...value, goal: +e.target.value })}>
          {Array.from({ length: 17 }, (_, i) => 1 + i * 0.5).map((n) => (
            <option key={n} value={n}>
              {score(n)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Meta semanal
        <select value={value.weekly} onChange={(e) => change({ ...value, weekly: +e.target.value })}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'dia' : 'dias'} de estudo
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
export function Goal({ close }: Close) {
  const { data, refresh, notify } = useApp()
  const [settings, set] = useState(data.settings)
  const [error, setError] = useState('')
  return (
    <Modal title="Metas de estudo" close={close}>
      <GoalFields value={settings} change={set} />
      <p className="muted">Um dia conta ao finalizar ao menos um treino. A semana começa na segunda-feira.</p>
      <ErrorNote error={error} />
      <button
        className="primary"
        onClick={async () => {
          try {
            await api('settings', { settings }, 'PUT')
            await refresh()
            close()
            notify('Metas atualizadas')
          } catch (e) {
            setError(message(e))
          }
        }}
      >
        <Check size={18} />
        Salvar metas
      </button>
    </Modal>
  )
}
function EngineFields({
  engine,
  update,
  audio,
}: {
  engine: Engine
  update: (v: Engine) => void
  audio?: boolean
}) {
  const { data } = useApp()
  const options: readonly Provider[] = audio ? audioProviders : (Object.keys(providers) as Provider[])
  const models = audio ? data.audioModels : data.models
  return (
    <div className="form-grid">
      <label>
        {audio ? 'Avaliador da gravação' : 'Provedor de IA'}
        <select
          value={engine.provider}
          onChange={(e) => {
            const provider = e.target.value as Provider
            update({ provider, model: models[provider] || '' })
          }}
        >
          {options.map((p) => (
            <option key={p} value={p}>
              {providers[p]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {audio ? 'Modelo com entrada de áudio' : 'Modelo'}
        <input
          maxLength={140}
          value={engine.model}
          placeholder={
            engine.provider === 'codex' ? 'Padrão do Codex' : models[engine.provider] || 'Nome do modelo'
          }
          onChange={(e) => update({ provider: engine.provider, model: e.target.value })}
        />
      </label>
    </div>
  )
}
export function Settings() {
  const { data, refresh, notify } = useApp()
  const [settings, set] = useState(data.settings)
  const [selected, setSelected] = useState<Skill>(
    skills.find((s) => location.hash.endsWith('/' + s)) || 'listening',
  )
  const [keys, setKeys] = useState<Partial<Record<Provider, string>>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const config = settings.modules[selected]
  function change(changes: Partial<typeof config>) {
    set({ ...settings, modules: { ...settings.modules, [selected]: { ...config, ...changes } } })
  }
  async function save(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (
      skills.some(
        (s) =>
          !settings.modules[s].prompt.trim() ||
          settings.modules[s].minutes.some((m) => m < 1 || m > 180 || !Number.isInteger(m)),
      )
    ) {
      setError('Revise os prompts e os tempos em todos os módulos. Use minutos inteiros entre 1 e 180.')
      return
    }
    setBusy(true)
    try {
      await api(
        'settings',
        { settings, keys: Object.fromEntries(Object.entries(keys).filter(([, v]) => v?.trim())) },
        'PUT',
      )
      await refresh()
      setKeys({})
      notify('Configurações salvas')
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="settings" onSubmit={save}>
      <header className="page-heading">
        <div>
          <h1>Configurações</h1>
          <p>Personalize seu treino de IELTS General Training.</p>
        </div>
        <button className="primary" disabled={busy}>
          <Check size={18} />
          Salvar alterações
        </button>
      </header>
      <ErrorNote error={error} />
      <section className="panel pad stack">
        <h2 className="row">
          <Settings2 />
          Treino por módulo
        </h2>
        <Skills skill={selected} change={setSelected} />
        <EngineFields engine={config} update={change} />
        {selected === 'speaking' && (
          <>
            <EngineFields
              engine={settings.evaluator}
              update={(evaluator) => set({ ...settings, evaluator })}
            />
            <small>
              A pergunta usa o primeiro modelo. A correção envia a gravação ao avaliador de áudio para
              analisar inclusive a pronúncia.
            </small>
          </>
        )}
        <label>
          Prompt de {labels[selected]}
          <textarea
            rows={4}
            required
            maxLength={6000}
            value={config.prompt}
            onChange={(e) => change({ prompt: e.target.value })}
          />
        </label>
        {!objective(selected) && (
          <label>
            Instruções para a correção
            <textarea
              rows={3}
              maxLength={6000}
              value={config.grading}
              onChange={(e) => change({ grading: e.target.value })}
            />
          </label>
        )}
        <small>
          Escreva em português ou em inglês. Os critérios do IELTS continuam ativos. As questões geradas vão
          para o banco compartilhado.
        </small>
        <div>
          <h3 className="row">
            <Clock3 size={18} />
            Tempo por exercício em minutos
          </h3>
          <div className="times">
            {parts[selected].map((p, i) => (
              <label key={p}>
                {partName(selected, i + 1)}
                <input
                  type="number"
                  min="1"
                  max="180"
                  required
                  value={config.minutes[i] || ''}
                  onChange={(e) => {
                    change({ minutes: config.minutes.map((m, j) => (j === i ? +e.target.value : m)) })
                  }}
                />
              </label>
            ))}
          </div>
        </div>
        <button className="text-link" type="button" onClick={() => change(data.defaults.modules[selected])}>
          <RotateCcw size={15} />
          Restaurar padrões de {labels[selected]}
        </button>
      </section>
      <section className="panel pad stack">
        <h2 className="row">
          <KeyRound />
          Conexões de IA
        </h2>
        <p className="muted">
          O Codex usa o login do CLI local. As chaves abaixo ficam na memória do servidor até ele ser
          reiniciado e valem para todos os perfis locais. Use o arquivo .env para mantê-las entre sessões.
        </p>
        <div className="row wrap note">
          Codex CLI {data.available.codex ? 'detectado' : 'não detectado'} · API compatível{' '}
          {data.available.compatible ? 'configurada' : 'requer AI_BASE_URL no .env'}
        </div>
        <div className="form-grid">
          {(['gemini', 'openai', 'anthropic', 'compatible'] as const).map((p) => (
            <label key={p}>
              {providers[p]}
              <input
                type="password"
                autoComplete="new-password"
                placeholder={data.available[p] ? 'Configurado · substituir chave' : 'Chave da API'}
                value={keys[p] || ''}
                onChange={(e) => setKeys({ ...keys, [p]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <small>
          O uso de provedores externos pode ter custo. Evite incluir informações pessoais nas respostas e nos
          prompts.
        </small>
      </section>
      <section className="panel pad stack">
        <h2>Perfil e metas</h2>
        <label>
          Nome
          <input
            value={settings.name}
            required
            maxLength={48}
            onChange={(e) => set({ ...settings, name: e.target.value })}
          />
        </label>
        <GoalFields value={settings} change={set} />
      </section>
      <ErrorNote error={error} />
      <div className="row between wrap">
        <a className="text-link" href="#/">
          Voltar ao painel <ArrowRight size={16} />
        </a>
        <button className="primary" disabled={busy}>
          <Check size={18} />
          Salvar alterações
        </button>
      </div>
    </form>
  )
}
