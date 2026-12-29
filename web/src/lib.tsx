import { createContext, useContext, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import {
  Headphones,
  BookOpen,
  PenLine,
  Mic,
  X,
  LoaderCircle,
  Clock3,
  ChevronRight,
  ArrowLeft,
  Plus,
} from 'lucide-react'
import { duration, labels, partName, objective } from '../../shared/domain'
import type { Skill, AppData, Entry, Attempt, Focus } from '../../shared/domain'

export const icons = { listening: Headphones, reading: BookOpen, writing: PenLine, speaking: Mic }
export const formatsInfo = {
  listening: '4 partes · 40 questões',
  reading: '3 seções · 40 questões',
  writing: '2 tarefas · 60 min',
  speaking: '3 partes · 11 a 14 min',
}
export const score = (value?: number | null) => (value == null ? '—' : value.toFixed(1))
export const time = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
export const shortDate = (date: number) =>
  new Date(date)
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    .replace(' de ', ' ')
    .replace('.', '')
export const pointsLabel = (entry: Entry) =>
  entry.points
    ? entry.points + ' questões'
    : entry.skill === 'writing'
      ? (entry.part === 1 ? '150' : '250') + ' palavras'
      : 'Prática oral'
export function go(route: string) {
  location.hash = '/' + route
}
// Pin a tab to its profile so switching in another tab never moves an in-progress response.
const currentProfile =
  sessionStorage.getItem('bandly.current') || localStorage.getItem('bandly.profile') || 'default'
sessionStorage.setItem('bandly.current', currentProfile)
export async function api<T>(url: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch('/api/' + url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Profile': currentProfile },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error('Sem conexão com o Bandly. Verifique se o servidor está ativo.')
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Não foi possível concluir.')
  return data
}
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Algo deu errado.')
export type Actions = {
  data: AppData
  refresh: () => Promise<void>
  create: (skill?: Skill, focus?: Focus) => void
  notify: (message: string) => void
  start: (entry: Entry) => void
  openGoal: () => void
}
export const Context = createContext<Actions>(null!)
export const useApp = () => useContext(Context)

export function Icon({ skill, size = 23 }: { skill: Skill; size?: number }) {
  const Glyph = icons[skill]
  return (
    <span className={'tile ' + skill}>
      <Glyph size={size} strokeWidth={2} />
    </span>
  )
}
export function Modal({
  title,
  children,
  close,
  locked,
  wide,
}: {
  title: string
  children: ReactNode
  close: () => void
  locked?: boolean
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      className={wide ? 'wide' : ''}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!locked) close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) close()
      }}
    >
      <div className="modal-body">
        <div className="row between">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" disabled={locked} aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Loading({ children = 'Carregando…' }: { children?: ReactNode }) {
  return (
    <div className="center muted" role="status">
      <LoaderCircle className="spin" size={21} />
      {children}
    </div>
  )
}
export function QuestionVisual({ rows }: { rows: string[][] }) {
  return (
    <div className="visual">
      <table lang="en">
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function ErrorNote({ error }: { error?: string }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null
}
export function Back({ to = '', children = 'Início' }: { to?: string; children?: ReactNode }) {
  return (
    <a className="back row" href={'#/' + to}>
      <ArrowLeft size={17} />
      {children}
    </a>
  )
}
export function NewButton({ skill }: { skill?: Skill }) {
  const { create } = useApp()
  return (
    <button className="primary new-btn" onClick={() => create(skill)}>
      <Plus size={20} />
      Novo exercício
    </button>
  )
}
export function BankRow({ entry, tried = false }: { entry: Entry; tried?: boolean }) {
  const { data, start } = useApp()
  return (
    <button className="line-item" onClick={() => start(entry)}>
      <Icon skill={entry.skill} size={20} />
      <span className="item-body">
        <strong lang="en">{entry.title}</strong>
        <small>
          {labels[entry.skill]} · {partName(entry.skill, entry.part)} · {pointsLabel(entry)}
          {tried && ' · Já praticado'}
        </small>
      </span>
      <span className="row subtle duration">
        <Clock3 size={15} />
        {duration(data.settings, entry)} min
      </span>
      <ChevronRight size={18} className="thin" />
    </button>
  )
}
export function AttemptRow({ item }: { item: Attempt }) {
  return (
    <a className="line-item" href={'#/resultado/' + item.id}>
      <Icon skill={item.skill} size={20} />
      <span className="item-body">
        <strong lang="en">{item.title}</strong>
        <small>
          {labels[item.skill]} · {shortDate(item.date)} · {time(item.seconds)}{' '}
          {objective(item.skill) && ' · ' + item.raw + '/' + item.total}
        </small>
      </span>
      {item.band !== null ? (
        <b className="band">{score(item.band)}</b>
      ) : (
        <small className="pending">Pendente</small>
      )}
      <ChevronRight size={18} className="thin" />
    </a>
  )
}
