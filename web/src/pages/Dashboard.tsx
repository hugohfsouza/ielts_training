import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  ListChecks,
  Pencil,
  Play,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Activity,
  Timer,
  BookMarked,
  Flag,
  Info,
  CircleCheck,
} from 'lucide-react'
import {
  duration,
  labels,
  moduleEstimate,
  objective,
  partName,
  skills,
  parts,
  halfBand,
} from '../../../shared/domain'
import type { Attempt, Skill, Entry } from '../../../shared/domain'
import {
  useApp,
  AttemptRow,
  BankRow,
  formatsInfo,
  icons,
  Icon,
  NewButton,
  pointsLabel,
  score,
  shortDate,
} from '../lib'

function Recommendation({ entry }: { entry: Entry }) {
  const { data, start } = useApp()
  const Glyph = icons[entry.skill]
  return (
    <div className="hero">
      <div className="eyebrow row">
        <Sparkles size={16} strokeWidth={2.2} />
        Treino recomendado
      </div>
      <h2 lang="en">{entry.title}</h2>
      <div className="meta row">
        <span>
          <Glyph />
          {labels[entry.skill]}
        </span>
        <i />
        <span>
          <ListChecks />
          {pointsLabel(entry)}
        </span>
        <i />
        <span>
          <Clock3 />
          {duration(data.settings, entry)} min
        </span>
      </div>
      <button className="primary start-btn" onClick={() => start(entry)}>
        <Play size={16} fill="currentColor" />
        Iniciar treino
      </button>
    </div>
  )
}
function Week() {
  const { data, openGoal } = useApp()
  const target = data.settings.weekly
  const today = new Date()
  const current = (today.getDay() + 6) % 7
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - current)
  const days = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
  const recent = data.attempts.filter((a) => a.date >= start.getTime())
  const done = new Set(recent.map((a) => (new Date(a.date).getDay() + 6) % 7))
  const total = recent.reduce((sum, a) => sum + a.seconds, 0)
  return (
    <section className="panel week">
      <div className="row between">
        <h2>Meta semanal</h2>
        <button className="icon-btn" aria-label="Editar meta semanal" onClick={openGoal}>
          <Pencil size={16} />
        </button>
      </div>
      <div className="row week-total">
        <strong>{done.size}</strong>
        <span>
          de {target} {target === 1 ? 'dia' : 'dias'} de estudo
        </span>
      </div>
      <div className="days">
        {days.map((day, i) => (
          <div key={i} className={(current === i ? 'today ' : '') + (done.has(i) ? 'done' : '')}>
            {day}
            <span>{done.has(i) && <Check size={16} />}</span>
          </div>
        ))}
      </div>
      <p className="row">
        <Clock3 size={16} />
        {total && total < 60 ? '< 1' : Math.round(total / 60)} min de estudo nesta semana
      </p>
      {done.size >= target && (
        <b className="success row">
          <CircleCheck size={18} />
          Meta da semana atingida!
        </b>
      )}
    </section>
  )
}
function GoalLink() {
  const { data, openGoal } = useApp()
  return (
    <button className="goal-link row" onClick={openGoal}>
      <Target size={17} />
      Meta <b>{score(data.settings.goal)}</b>
      <Pencil size={13} />
    </button>
  )
}
function ModuleCards() {
  const { data } = useApp()
  return (
    <div className="cards">
      {skills.map((s) => {
        const estimate = moduleEstimate(data.attempts, s)
        const total = data.attempts.filter((a) => a.skill === s).length
        return (
          <a key={s} className={'panel module-card ' + s} href={'#/' + s}>
            <div className="row between">
              <Icon skill={s} size={24} />
              <ArrowUpRight size={19} className="out" />
            </div>
            <h3>{labels[s]}</h3>
            {estimate == null ? (
              <span className="subtle">{formatsInfo[s]}</span>
            ) : (
              <span className="subtle">
                <b className="grade">{score(estimate)}</b> estimada · {total}{' '}
                {total === 1 ? 'treino' : 'treinos'}
              </span>
            )}
          </a>
        )
      })}
    </div>
  )
}
export function Dashboard() {
  const { data } = useApp()
  const { settings, attempts, bank } = data
  const played = new Set(attempts.map((a) => a.exerciseId))
  const estimates = skills.map((s) => moduleEstimate(attempts, s))
  const overall = estimates.every((v) => v !== null)
    ? halfBand(estimates.reduce((sum, v) => sum + v, 0) / 4)
    : null
  // Give every skill a turn, then favour the weakest area. Prefer untried material.
  const order = [...skills].sort(
    (a, b) => (moduleEstimate(attempts, a) ?? -1) - (moduleEstimate(attempts, b) ?? -1),
  )
  const next =
    order.flatMap((s) => bank.filter((e) => e.skill === s && !played.has(e.id)))[0] ||
    bank.find((e) => e.skill === order[0] && e.id !== attempts[0]?.exerciseId) ||
    bank[0]
  const today = new Date()
  const date = today.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Olá, {settings.name.split(' ')[0]}!</h1>
          <p className="row">
            <CalendarDays size={16} />
            <span>
              {date[0].toUpperCase() + date.slice(1)}
              <span className="year"> de {today.getFullYear()}</span>
            </span>
          </p>
        </div>
        <NewButton />
      </header>
      <Recommendation entry={next} />
      <div className="section-head">
        <h2>Módulos de estudo</h2>
        <GoalLink />
      </div>
      <ModuleCards />
      <div className="lower-grid">
        <section className="panel list-panel">
          <div className="row between">
            <h2>{attempts.length ? 'Atividade recente' : 'Para praticar'}</h2>
            <a className="text-link" href={attempts.length ? '#/historico' : '#/banco'}>
              {attempts.length ? 'Ver histórico' : 'Ver banco'}
              <ArrowRight size={16} />
            </a>
          </div>
          {attempts.length
            ? attempts.slice(0, 4).map((a) => <AttemptRow key={a.id} item={a} />)
            : bank
                .filter((e) => e.id !== next.id)
                .slice(0, 3)
                .map((e) => <BankRow key={e.id} entry={e} />)}
        </section>
        <div className="stack">
          <Week />
          {overall != null && (
            <section className="panel pad">
              <div className="row between">
                <h3>Nota geral estimada</h3>
                <b className="band">{score(overall)}</b>
              </div>
              <p className="muted">
                {overall >= settings.goal
                  ? 'Você alcançou a meta nos treinos.'
                  : 'Faltam ' + score(settings.goal - overall) + ' pontos para a meta.'}
              </p>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
function Evolution({ items }: { items: Attempt[] }) {
  const { data } = useApp()
  const [amount, setAmount] = useState(10)
  const scored = items
    .filter((a) => a.band != null)
    .slice(0, amount)
    .reverse()
  const w = 780,
    h = 175
  const x = (i: number) => (scored.length === 1 ? w / 2 : 38 + ((w - 70) * i) / (scored.length - 1))
  const y = (v: number) => 12 + h - (v * h) / 9
  const targetY = y(data.settings.goal)
  const coords = scored.map((a, i) => x(i) + ',' + y(a.band!)).join(' ')
  return (
    <section className="panel graph">
      <div className="row between wrap">
        <h2>Evolução das notas</h2>
        <select
          aria-label="Período do gráfico"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
        >
          {[5, 10, 20, 50].map((n) => (
            <option value={n} key={n}>
              Últimos {n} treinos
            </option>
          ))}
        </select>
      </div>
      {!scored.length ? (
        <div className="empty">
          <TrendingUp size={32} />
          <h3>Seu gráfico começa no primeiro treino</h3>
          <p>Conclua um exercício com nota para acompanhar sua evolução.</p>
        </div>
      ) : (
        <div className="graph-box">
          <svg
            viewBox="0 0 780 221"
            role="img"
            aria-label={'Notas em ordem cronológica: ' + scored.map((a) => score(a.band)).join(', ')}
          >
            {[0, 3, 6, 9].map((n) => (
              <g key={n}>
                <text x="0" y={y(n) + 5}>
                  {n}
                </text>
                <path d={'M26 ' + y(n) + ' H770'} stroke="#e0e8eb" />
              </g>
            ))}
            <path d={'M26 ' + targetY + ' H770'} stroke="#849ba3" strokeDasharray="6,6" />
            <polyline
              points={coords}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {scored.map((a, i) => (
              <g key={a.id}>
                <circle
                  cx={x(i)}
                  cy={y(a.band!)}
                  r={amount > 20 ? 4 : 6}
                  stroke="white"
                  strokeWidth="2"
                  fill="currentColor"
                >
                  <title>
                    {shortDate(a.date)} · {a.title} · {score(a.band)}
                  </title>
                </circle>
                {scored.length <= 10 && (
                  <text x={x(i)} y={y(a.band!) + (a.band! > 8 ? 22 : -11)} textAnchor="middle">
                    {score(a.band)}
                  </text>
                )}
                {i % Math.ceil(scored.length / 7) === 0 && (
                  <text x={x(i)} y="216" textAnchor="middle">
                    {shortDate(a.date)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      )}
      <div className="row between wrap graph-note">
        <span className="row">
          <i />
          Nota por treino
        </span>
        <GoalLink />
      </div>
    </section>
  )
}
function FocusAreas({ skill }: { skill: Skill }) {
  const { data, create } = useApp()
  const rows = data.breakdown[skill]
  if (!rows.length) return null
  return (
    <section className="panel pad breakdown">
      <h2>{objective(skill) ? 'Acertos por tipo de questão' : 'Médias por critério'}</h2>
      <p className="muted">
        Até cinco treinos com nota, em ordem de desempenho. Selecione um item para praticar.
      </p>
      {rows.map((row) => (
        <button key={row.label} onClick={() => create(skill, row)}>
          <span lang="en">{row.label}</span>
          <progress value={row.value} max={row.total} />
          <strong>
            {objective(skill) ? row.value + ' / ' + row.total : score((9 * row.value) / row.total) + ' / 9'}
          </strong>
          <ArrowUpRight size={16} />
        </button>
      ))}
    </section>
  )
}
export function ModuleHome({ skill }: { skill: Skill }) {
  const { data } = useApp()
  const items = data.attempts.filter((a) => a.skill === skill)
  const onTime = items.filter((a) => a.seconds <= a.target).length
  const available = data.bank.filter((e) => e.skill === skill)
  const estimate = moduleEstimate(items, skill)
  const last = items.filter((a) => a.band != null).slice(0, 2)
  const change = last.length === 2 ? last[0].band! - last[1].band! : null
  return (
    <div className={skill}>
      <header className="page-heading">
        <div className="row">
          <Icon skill={skill} size={26} />
          <div>
            <h1>{labels[skill]}</h1>
            <p>General Training · {formatsInfo[skill]}</p>
          </div>
        </div>
        <NewButton skill={skill} />
      </header>
      <div className="stats">
        <div className="panel">
          <span>
            <Activity />
            Nota estimada
          </span>
          <strong>{score(estimate)}</strong>
          <small>/ 9.0</small>
        </div>
        <div className="panel">
          <span>
            <BookMarked />
            Treinos concluídos
          </span>
          <strong>{items.length}</strong>
        </div>
        <div className="panel">
          <span>
            <Timer />
            Dentro do tempo
          </span>
          <strong>{items.length ? Math.round((100 * onTime) / items.length) + '%' : '—'}</strong>
        </div>
      </div>
      <Evolution items={items} />
      <details className="help">
        <summary>
          <Info size={16} />
          Como a nota é estimada?
        </summary>
        <p>
          Usamos até cinco treinos com nota, arredondados para a meia banda mais próxima.{' '}
          {objective(skill)
            ? 'A proporção de acertos é projetada para 40 questões e convertida pela tabela de ' +
              labels[skill] +
              '. Treinos curtos podem variar bastante.'
            : skill === 'writing'
              ? 'Calculamos a média das últimas cinco cartas e das últimas cinco redações. A Task 2 vale o dobro. Com apenas uma das tarefas, a estimativa é parcial.'
              : 'A IA avalia o áudio por quatro critérios de mesmo peso. Uma resposta isolada não representa a entrevista inteira.'}{' '}
          Incluímos repetições. É uma referência de prática, sem validade oficial.
        </p>
        <a
          className="text-link"
          href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"
          target="_blank"
          rel="noreferrer"
        >
          Critérios oficiais <ArrowUpRight size={15} />
        </a>
      </details>
      {change != null && (
        <p className="row insight">
          <Flag size={18} />
          {change === 0
            ? 'Você manteve a nota do treino anterior.'
            : 'Sua nota ' +
              (change > 0 ? 'subiu ' : 'caiu ') +
              score(Math.abs(change)) +
              ' em relação ao treino anterior.'}
        </p>
      )}
      <FocusAreas skill={skill} />
      <section className="panel list-panel">
        <div className="row between">
          <h2>Últimos exercícios</h2>
          <a href={'#/historico/' + skill} className="text-link">
            Histórico <ChevronRight size={16} />
          </a>
        </div>
        {items.length ? (
          items.slice(0, 5).map((item) => <AttemptRow item={item} key={item.id} />)
        ) : (
          <p className="muted">Você ainda não concluiu um treino de {labels[skill]}.</p>
        )}
      </section>
      <div className="section-head">
        <h2>Pratique agora</h2>
        <a href={'#/banco/' + skill} className="text-link">
          Ver banco <ArrowRight size={16} />
        </a>
      </div>
      <div className="panel lines">
        {available.slice(0, 3).map((e) => (
          <BankRow key={e.id} entry={e} />
        ))}
      </div>
    </div>
  )
}
export function Library({ history, filter }: { history: boolean; filter?: string }) {
  const { data } = useApp()
  const [skill, setSkill] = useState<Skill | undefined>(skills.find((s) => s === filter))
  const [part, setPart] = useState(0)
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(25)
  const matches = (e: Entry | Attempt) =>
    (!skill || e.skill === skill) &&
    (!part || e.part === part) &&
    e.title.toLowerCase().includes(q.trim().toLowerCase())
  const items = (history ? data.attempts : data.bank).filter(matches)
  const tried = new Set(data.attempts.map((a) => a.exerciseId))
  return (
    <>
      <header className="page-heading">
        <div>
          <h1>{history ? 'Histórico' : 'Banco de questões'}</h1>
          <p>
            {history
              ? 'Consulte as respostas e as correções dos seus treinos.'
              : 'Escolha um exercício salvo ou crie um novo com IA.'}
          </p>
        </div>
        <NewButton skill={skill} />
      </header>
      <div className="tabs">
        <button
          className={!skill ? 'selected' : ''}
          onClick={() => {
            setSkill(undefined)
            setPart(0)
          }}
        >
          Todos
        </button>
        {skills.map((s) => (
          <button
            key={s}
            className={skill === s ? 'selected' : ''}
            onClick={() => {
              setSkill(s)
              setPart(0)
            }}
          >
            {labels[s]}
          </button>
        ))}
      </div>
      <div className="filters row wrap">
        <label className="row search">
          <Search size={19} />
          <input
            type="search"
            placeholder="Buscar exercício"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        {skill && (
          <select aria-label="Parte da prova" value={part} onChange={(e) => setPart(+e.target.value)}>
            <option value={0}>Todas as partes</option>
            {parts[skill].map((p, i) => (
              <option key={i} value={i + 1}>
                {partName(skill, i + 1)} · {p}
              </option>
            ))}
          </select>
        )}
        <span className="subtle">
          {items.length} {items.length === 1 ? 'resultado' : 'resultados'}
        </span>
      </div>
      <div className="panel lines">
        {items
          .slice(0, limit)
          .map((item) =>
            'exerciseId' in item ? (
              <AttemptRow item={item} key={item.id} />
            ) : (
              <BankRow key={item.id} entry={item} tried={tried.has(item.id)} />
            ),
          )}
        {!items.length && (
          <div className="empty">
            <Search />
            <h3>
              {history && !data.attempts.length ? 'Seu histórico está vazio' : 'Nenhum exercício encontrado'}
            </h3>
            <a
              href="#/banco"
              className="text-link"
              onClick={() => {
                setQ('')
                setPart(0)
                setSkill(undefined)
              }}
            >
              Explorar o banco de questões <ArrowRight size={16} />
            </a>
          </div>
        )}
        {limit < items.length && (
          <button className="secondary load-more" onClick={() => setLimit(limit + 25)}>
            Ver mais
          </button>
        )}
      </div>
    </>
  )
}
