import { useEffect, useState } from 'react'
import { Check, Send, Clock3, LoaderCircle, Info } from 'lucide-react'
import { duration, wordCount, labels, partName, types, objective, providers } from '../../../shared/domain'
import type { Answer, Prompt, Exercise } from '../../../shared/domain'
import { useApp, Icon, Modal, api, Back, ErrorNote, Loading, message, time, go, QuestionVisual } from '../lib'
import { ListeningAudio, Recorder } from '../components/Audio'

function Question({
  q,
  index,
  answer,
  change,
}: {
  q: Prompt
  index: number
  answer: Answer
  change: (value: Answer) => void
}) {
  const selected = Array.isArray(answer) ? answer : []
  const count = q.select || 1
  const multi = count > 1
  return (
    <fieldset className="question" lang="en">
      <legend>
        <span className="index">{index + 1}</span>
        {types[q.kind]}
      </legend>
      <p>{q.text}</p>
      {q.visual && <QuestionVisual rows={q.visual} />}
      {q.options ? (
        <>
          {multi && <small>Choose {count} answers.</small>}
          <div className="options">
            {q.options.map((op, i) => {
              const chosen = multi ? selected.includes(op) : answer === op
              return (
                <label className={chosen ? 'picked' : ''} key={i}>
                  <input
                    type={multi ? 'checkbox' : 'radio'}
                    name={'item' + index}
                    checked={chosen}
                    disabled={multi && selected.length >= count && !chosen}
                    onChange={() =>
                      change(!multi ? op : chosen ? selected.filter((v) => v !== op) : [...selected, op])
                    }
                  />
                  {op}
                </label>
              )
            })}
          </div>
        </>
      ) : (
        <label className="gap">
          <small>
            Use {q.limit === 1 ? 'ONE word or number' : 'no more than ' + q.limit + ' words or numbers'}.
          </small>
          <input
            value={answer}
            maxLength={200}
            aria-label={'Answer ' + (index + 1)}
            autoComplete="off"
            spellCheck={false}
            placeholder="Your answer"
            onChange={(e) => change(e.target.value)}
          />
          {typeof answer === 'string' && wordCount(answer) > q.limit! && (
            <small className="warn">Word limit exceeded</small>
          )}
        </label>
      )}
    </fieldset>
  )
}
type Draft = { id: string; started: number; answers: Answer[]; essay: string }
function Workout({ exercise }: { exercise: Exercise }) {
  const { data, refresh } = useApp()
  const { skill, questions, part } = exercise
  const key = ['bandly', data.profile, exercise.id].join('.')
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = sessionStorage.getItem(key)
    return saved
      ? JSON.parse(saved)
      : {
          id: crypto.randomUUID(),
          started: Date.now(),
          answers: questions.map(() => ''),
          essay: '',
        }
  })
  const [now, setNow] = useState(Date.now())
  const [audio, setAudio] = useState('')
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<'send' | 'discard'>()
  const target = duration(data.settings, exercise) * 60
  const elapsed = Math.max(0, Math.floor((now - draft.started) / 1000))
  const expired = elapsed > target
  const minimum = part === 1 ? 150 : 250
  const words = wordCount(draft.essay)
  const { settings } = data
  const engine = skill === 'speaking' ? settings.evaluator : settings.modules[skill]
  const enabled = data.available[engine.provider]
  const answered = draft.answers.reduce<number>(
    (total, v) => total + (Array.isArray(v) ? v.length : +!!v.trim()),
    0,
  )
  const missing = objective(skill) ? exercise.points - answered : skill === 'writing' ? minimum - words : 0
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    sessionStorage.setItem(key, JSON.stringify(draft))
  }, [draft, key])
  useEffect(() => {
    if (!audio && !recording) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [audio, recording])
  async function send() {
    if (busy) return
    setBusy(true)
    setError('')
    setConfirm(undefined)
    try {
      const result = await api<{ id: string }>('attempts', {
        id: draft.id,
        exerciseId: exercise.id,
        seconds: Math.max(0, Math.floor((Date.now() - draft.started) / 1000)),
        answers: draft.answers,
        essay: draft.essay,
        audio: audio.split(',')[1],
      })
      sessionStorage.removeItem(key)
      if (!objective(skill) && enabled) sessionStorage.setItem('grade.' + result.id, 'yes')
      await refresh()
      go('resultado/' + result.id)
    } catch (e) {
      setError(message(e))
      setBusy(false)
    }
  }
  const sendDisabled =
    busy || recording || (skill === 'writing' && !draft.essay.trim()) || (skill === 'speaking' && !audio)
  return (
    <div className={'study ' + skill}>
      <Back to={skill}>{labels[skill]}</Back>
      <header className="study-head row between">
        <div className="row">
          <Icon skill={skill} />
          <div>
            <small>
              {labels[skill]} · {partName(skill, part)} · {duration(settings, exercise)} min
            </small>
            <h1 lang="en">{exercise.title}</h1>
          </div>
        </div>
        <div className={'clock ' + (expired ? 'late' : target - elapsed <= 60 ? 'soon' : '')} role="timer">
          <Clock3 size={18} />
          {expired ? '+' : ''}
          {time(Math.abs(target - elapsed))}
        </div>
      </header>
      {expired && (
        <p className="notice" role="status">
          Tempo esgotado. Você pode terminar o treino. O tempo extra ficará registrado.
        </p>
      )}
      <div className="work-grid">
        <div className="source panel pad stack">
          {skill === 'listening' ? (
            <>
              <ListeningAudio exercise={exercise} />
              <p className="muted">
                Leia as questões antes de ouvir. Responda em inglês e respeite o limite de palavras.
              </p>
              <div className="row between">
                <h3>Progresso</h3>
                <b>
                  {answered} / {exercise.points}
                </b>
              </div>
              <progress max={exercise.points} value={answered} />
            </>
          ) : (
            <>
              <h3>
                {skill === 'reading'
                  ? 'Reading passage'
                  : skill === 'writing'
                    ? 'Writing task'
                    : 'Speaking prompt'}
              </h3>
              <div className="passage" lang="en">
                {exercise.passage}
              </div>
              {skill === 'writing' && (
                <p className="note" lang="en">
                  Write at least {minimum} words.{' '}
                  {part === 1 ? 'You do not need to include any addresses.' : 'Write in complete paragraphs.'}
                </p>
              )}
              {skill === 'speaking' && part === 2 && (
                <div className="note">
                  <strong>{elapsed < 60 ? 'Preparação · ' + time(60 - elapsed) : 'Hora de falar'}</strong>
                  <p>
                    Prepare-se por 1 minuto e fale por 1 a 2 minutos. Inicie a gravação quando estiver pronto.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
        <div className="panel response pad">
          {objective(skill) ? (
            <>
              <div className="row between">
                <h2>Questões</h2>
                <small>
                  {answered} de {exercise.points} respostas
                </small>
              </div>
              {questions.map((q, i) => (
                <Question
                  key={i}
                  q={q}
                  index={i}
                  answer={draft.answers[i]}
                  change={(v) =>
                    setDraft({ ...draft, answers: draft.answers.map((a, j) => (i === j ? v : a)) })
                  }
                />
              ))}
            </>
          ) : (
            <>
              {skill === 'writing' ? (
                <>
                  <div className="row between">
                    <h2>Sua resposta</h2>
                    <small className={words >= minimum ? 'success' : ''}>
                      {words} / {minimum} palavras
                    </small>
                  </div>
                  <textarea
                    lang="en"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className="essay"
                    maxLength={40000}
                    aria-label="Sua resposta"
                    placeholder="Start writing here…"
                    value={draft.essay}
                    onChange={(e) => setDraft({ ...draft, essay: e.target.value })}
                  />
                </>
              ) : (
                <Recorder response={audio} change={setAudio} active={setRecording} />
              )}
              <div className={'row privacy ' + (enabled ? 'muted' : 'notice')}>
                <Info size={17} />
                {enabled
                  ? (skill === 'writing'
                      ? 'Seu texto será enviado para '
                      : 'Sua gravação será enviada para ') +
                    providers[engine.provider] +
                    ' para avaliação.'
                  : 'Salve o treino agora e configure ' +
                    providers[engine.provider] +
                    ' depois para receber a correção.'}
              </div>
            </>
          )}
          <ErrorNote error={error} />
          <div className="actions row between wrap">
            <button className="subtle" disabled={busy} onClick={() => setConfirm('discard')}>
              Descartar treino
            </button>
            <button
              className="primary"
              disabled={sendDisabled}
              onClick={() => (missing > 0 ? setConfirm('send') : send())}
            >
              {busy ? (
                <LoaderCircle size={18} className="spin" />
              ) : objective(skill) ? (
                <Check size={19} />
              ) : (
                <Send size={17} />
              )}
              {objective(skill) ? 'Marcar como feito' : enabled ? 'Enviar resposta' : 'Salvar resposta'}
            </button>
          </div>
        </div>
      </div>
      {confirm && (
        <Modal
          title={confirm === 'discard' ? 'Descartar treino?' : 'Enviar assim mesmo?'}
          close={() => setConfirm(undefined)}
        >
          <p className="muted">
            {confirm === 'discard'
              ? 'O tempo e as respostas deste treino serão apagados. O exercício continuará no banco.'
              : skill === 'writing'
                ? 'Ainda faltam ' +
                  missing +
                  ' palavras para o mínimo da tarefa. A avaliação pode ser prejudicada.'
                : 'Você deixou ' +
                  missing +
                  ' de ' +
                  exercise.points +
                  ' respostas em branco. Elas serão contadas como erros.'}
          </p>
          <div className="row between wrap">
            <button className="secondary" onClick={() => setConfirm(undefined)}>
              Continuar treino
            </button>
            {confirm === 'send' ? (
              <button className="primary" onClick={send}>
                Enviar assim mesmo
              </button>
            ) : (
              <button
                className="danger"
                onClick={() => {
                  sessionStorage.removeItem(key)
                  go(skill)
                }}
              >
                Descartar
              </button>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

export function Practice({ id }: { id: string }) {
  const [exercise, setExercise] = useState<Exercise>()
  const [error, setError] = useState('')
  useEffect(() => {
    api<Exercise>('exercises/' + id)
      .then(setExercise)
      .catch((e) => setError(message(e)))
  }, [id])
  if (error)
    return (
      <>
        <Back />
        <ErrorNote error={error} />
      </>
    )
  return exercise ? <Workout exercise={exercise} /> : <Loading>Preparando seu exercício…</Loading>
}
