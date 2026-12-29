import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, CircleX, Clock3, RotateCcw, Sparkles, Zap } from 'lucide-react'
import { criteria, labels, objective, partName, types, providers } from '../../../shared/domain'
import type { Grade, Review, Mark } from '../../../shared/domain'
import {
  useApp,
  api,
  Back,
  ErrorNote,
  Loading,
  message,
  score,
  time,
  shortDate,
  QuestionVisual,
} from '../lib'
import { ListeningAudio } from '../components/Audio'

function Marked({ mark, index, visual }: { mark: Mark; index: number; visual?: string[][] }) {
  const correct = mark.points === mark.total
  const given = Array.isArray(mark.given) ? mark.given.join(', ') : mark.given
  return (
    <article className="marked">
      <div className={'row ' + (correct ? 'success' : 'warn')}>
        {correct ? <CheckCircle2 size={19} /> : <CircleX size={19} />}
        <b>
          {index + 1}. {types[mark.kind]}
        </b>
        <span className="push">
          {mark.points}/{mark.total}
        </span>
      </div>
      <h3 lang="en">{mark.text}</h3>
      {visual && <QuestionVisual rows={visual} />}
      <p>
        Sua resposta <b lang="en">{given || 'Em branco'}</b>
      </p>
      {!correct && (
        <p>
          Gabarito{' '}
          <b className="success" lang="en">
            {mark.correct.join(mark.total > 1 ? ', ' : ' / ')}
          </b>
        </p>
      )}
      {mark.exceeded && <small className="warn">Limite de palavras excedido</small>}
      <p className="muted">{mark.explanation}</p>
    </article>
  )
}
function Feedback({ grade, review }: { grade: Grade; review: Review }) {
  const titles = criteria(review.skill === 'writing' ? 'writing' : 'speaking', review.part)
  return (
    <div className="stack">
      <h2>Avaliação por critério</h2>
      <p>{grade.summary}</p>
      {grade.criteria.map((c, i) => (
        <article className="criterion" key={i}>
          <div className="row between">
            <h3 lang="en">{titles[i]}</h3>
            <b className="band">{score(c.score)}</b>
          </div>
          <p>{c.feedback}</p>
        </article>
      ))}
      {grade.corrections.length > 0 && <h2>Correções sugeridas</h2>}
      {grade.corrections.map((item, i) => (
        <article key={i} className="criterion">
          <p lang="en" className="warn">
            {item.original}
          </p>
          <p lang="en" className="success">
            <b>{item.suggestion}</b>
          </p>
          <p>{item.reason}</p>
        </article>
      ))}
      <div className="note">
        <h3 className="row">
          <Zap size={18} />
          No próximo treino
        </h3>
        <p>{grade.next}</p>
      </div>
      <small>Avaliação por IA · {review.reviewer} · 25% por critério</small>
    </div>
  )
}
export function Result({ id }: { id: string }) {
  const { data, refresh, start } = useApp()
  const [review, setReview] = useState<Review>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const load = () => api<Review>('attempts/' + id).then(setReview)
  async function grade() {
    setBusy(true)
    setError('')
    try {
      await api('attempts/' + id + '/grade', {})
      await Promise.all([load(), refresh()])
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    load()
      .then(() => {
        const key = 'grade.' + id
        if (sessionStorage.getItem(key)) {
          sessionStorage.removeItem(key)
          grade()
        }
      })
      .catch((e) => setError(message(e)))
  }, [id])
  if (!review)
    return error ? (
      <>
        <Back />
        <ErrorNote error={error} />
      </>
    ) : (
      <Loading />
    )
  const { skill, exercise, band, raw, total, seconds, target } = review
  const onTime = seconds <= target
  const engine = skill === 'speaking' ? data.settings.evaluator : data.settings.modules[skill]
  return (
    <div className={'study ' + skill}>
      <Back to={skill}>{labels[skill]}</Back>
      <header className="page-heading">
        <div>
          <h1>{review.title}</h1>
          <p>
            {partName(skill, review.part)} · {shortDate(review.date)} · Treino concluído
          </p>
        </div>
        <button className="secondary" onClick={() => start(exercise)}>
          <RotateCcw size={17} />
          Refazer
        </button>
      </header>
      <div className="panel result-summary">
        <div>
          <small>Nota estimada</small>
          <h2>
            {score(band)} <small>/ 9.0</small>
          </h2>
        </div>
        {raw !== null && (
          <div>
            <small>Acertos</small>
            <h2>
              {raw} / {total}
            </h2>
          </div>
        )}
        <div>
          <small>Tempo usado</small>
          <h2>
            {time(seconds)} <small>/ {time(target)}</small>
          </h2>
        </div>
        <div className={'row ' + (onTime ? 'success' : 'warn')}>
          <Clock3 size={19} />
          {onTime ? 'Dentro do tempo' : 'Tempo excedido'}
        </div>
      </div>
      <p className="muted caption">
        {objective(skill)
          ? 'A nota é uma projeção dos acertos para 40 questões. Treinos curtos têm maior margem de erro.'
          : 'O resultado é uma estimativa para esta tarefa. A prova completa avalia outras respostas.'}
      </p>
      <div className="work-grid">
        <section className="panel pad stack source">
          {skill === 'listening' && <ListeningAudio exercise={exercise} review />}
          <h2>{skill === 'listening' ? 'Transcrição' : skill === 'reading' ? 'Texto' : 'Proposta'}</h2>
          <div className="passage" lang="en">
            {exercise.passage}
          </div>
          {review.audio && (
            <>
              <h3>Sua gravação</h3>
              <audio src={review.audio} controls />
            </>
          )}
          {review.essay && (
            <>
              <h3>Seu texto</h3>
              <div className="passage" lang="en">
                {review.essay}
              </div>
            </>
          )}
          {review.grade?.transcript && (
            <>
              <h3>Transcrição da IA</h3>
              <div className="passage" lang="en">
                {review.grade.transcript}
              </div>
            </>
          )}
        </section>
        <section className="panel pad">
          {review.marks ? (
            <>
              <h2>Correção comentada</h2>
              {review.marks.map((mark, i) => (
                <Marked key={i} mark={mark} index={i} visual={exercise.questions[i].visual} />
              ))}
            </>
          ) : review.grade ? (
            <Feedback grade={review.grade} review={review} />
          ) : busy ? (
            <Loading>A IA está avaliando sua resposta…</Loading>
          ) : (
            <div className="stack">
              <h2>Resposta salva</h2>
              <ErrorNote error={error} />
              <p>
                Sua correção está pendente. Se necessário, ajuste o modelo ou a chave e volte pelo histórico.
                Só treinos com nota entram na estimativa.
              </p>
              {data.available[engine.provider] && (
                <button className="primary" onClick={grade}>
                  <Sparkles size={18} />
                  Corrigir com {providers[engine.provider]}
                </button>
              )}
              <a className="text-link" href={'#/configuracoes/' + skill}>
                Configurar avaliação <ArrowRight size={16} />
              </a>
            </div>
          )}
        </section>
      </div>
      <div className="section-head">
        <a href={'#/' + skill} className="text-link">
          Ver evolução em {labels[skill]} <ArrowRight size={17} />
        </a>
      </div>
    </div>
  )
}
