import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutGrid,
  LibraryBig,
  History,
  Settings2,
  Menu,
  X,
  ChevronsUpDown,
  Check,
  Plus,
  CheckCircle2,
} from 'lucide-react'
import { labels, skills } from '../../shared/domain'
import type { Skill, AppData, Entry, Focus } from '../../shared/domain'
import { api, Context, icons, Modal, ErrorNote, message, Loading, go } from './lib'
import { Dashboard, ModuleHome, Library } from './pages/Dashboard'
import { Settings, CreateExercise, Goal } from './pages/Settings'
import { Practice } from './pages/Practice'
import { Result } from './pages/Result'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/plus-jakarta-sans'
import './style.css'
import './pages/study.css'

function Profiles({ data, close }: { data: AppData; close: () => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  function switchTo(id: string) {
    localStorage.setItem('bandly.profile', id)
    sessionStorage.setItem('bandly.current', id)
    location.hash = '/'
    location.reload()
  }
  return (
    <Modal title="Perfis de estudo" close={close}>
      <p className="muted">
        Os perfis deste computador compartilham as questões. Cada um tem metas, histórico e configurações
        próprios. Não há senha entre perfis locais.
      </p>
      <div>
        {data.profiles.map((p) => (
          <button className="line-item" key={p.id} onClick={() => switchTo(p.id)}>
            <span className="avatar">{p.name[0]}</span>
            <strong className="grow">{p.name}</strong>
            {p.id === data.profile && <Check />}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            switchTo((await api<{ id: string }>('profiles', { name })).id)
          } catch (e) {
            setError(message(e))
          }
        }}
      >
        <input
          required
          maxLength={48}
          value={name}
          placeholder="Nome do novo perfil"
          aria-label="Nome do novo perfil"
          onChange={(e) => setName(e.target.value)}
        />
        <button className="primary">
          <Plus size={18} />
          Criar
        </button>
      </form>
      <ErrorNote error={error} />
    </Modal>
  )
}
function App() {
  const [data, setData] = useState<AppData>()
  const [route, setRoute] = useState(location.hash.slice(2))
  const [drawer, setDrawer] = useState(false)
  const [modal, setModal] = useState<'profiles' | 'goal' | 'new'>()
  const [chosen, setChosen] = useState<Skill>()
  const [focus, setFocus] = useState<Focus>()
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [page, id] = route.split('/')
  const skill = skills.find((s) => s === page)
  const refresh = async () => setData(await api<AppData>('home'))
  useEffect(() => {
    refresh().catch((e) => setError(message(e)))
    function change() {
      setDrawer(false)
      setRoute(location.hash.slice(2))
      setModal(undefined)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timer)
  }, [toast])
  if (!data)
    return error ? (
      <div className="center column">
        <ErrorNote error={error} />
        <button
          className="primary"
          onClick={() => {
            localStorage.removeItem('bandly.profile')
            sessionStorage.removeItem('bandly.current')
            location.reload()
          }}
        >
          Reconectar
        </button>
      </div>
    ) : (
      <Loading />
    )
  function create(skill?: Skill, preset?: Focus) {
    setChosen(skill)
    setFocus(preset)
    setModal('new')
  }
  const close = () => setModal(undefined)
  const start = (entry: Entry) => go('praticar/' + entry.id)
  const nav = (path: string, name: string, Glyph: typeof LayoutGrid, tone = '') => (
    <a
      key={path}
      className={'nav-link ' + tone}
      href={'#/' + path}
      onClick={() => setDrawer(false)}
      aria-current={page === path ? 'page' : undefined}
    >
      <Glyph size={20} />
      {name}
    </a>
  )
  const logo = (
    <a href="#/" className="logo" onClick={() => setDrawer(false)}>
      <img src="/mark.svg" width={37} alt="" />
      Bandly
    </a>
  )
  return (
    <Context.Provider
      value={{ data, refresh, create, notify: setToast, start, openGoal: () => setModal('goal') }}
    >
      <div className="mobile-bar">
        <button aria-label="Abrir menu" className="icon-btn" onClick={() => setDrawer(true)}>
          <Menu />
        </button>
        {logo}
      </div>
      {drawer && <button aria-label="Ocultar menu" className="overlay" onClick={() => setDrawer(false)} />}
      <aside className={drawer ? 'drawer' : ''}>
        <div className="brand row between">
          {logo}
          <button className="icon-btn mobile-only" aria-label="Fechar menu" onClick={() => setDrawer(false)}>
            <X />
          </button>
        </div>
        <nav>
          {nav('', 'Visão geral', LayoutGrid)}
          {nav('banco', 'Banco de questões', LibraryBig)}
          {nav('historico', 'Histórico', History)}
          <h3 className="eyebrow">Módulos</h3>
          {skills.map((s) => nav(s, labels[s], icons[s], s))}
        </nav>
        <div className="nav-bottom">
          {nav('configuracoes', 'Configurações', Settings2)}
          <button
            className="profile"
            onClick={() => {
              setModal('profiles')
              setDrawer(false)
            }}
          >
            <span className="avatar">{data.settings.name[0]}</span>
            <span className="item-body">
              <strong>{data.settings.name}</strong>
              <small>General Training</small>
            </span>
            <ChevronsUpDown size={17} />
          </button>
        </div>
      </aside>
      <main>
        <div className="container" key={route}>
          {skill ? (
            <ModuleHome skill={skill} />
          ) : page === 'configuracoes' ? (
            <Settings />
          ) : page === 'banco' || page === 'historico' ? (
            <Library history={page === 'historico'} filter={id} />
          ) : page === 'praticar' && id ? (
            <Practice id={id} />
          ) : page === 'resultado' && id ? (
            <Result id={id} />
          ) : (
            <Dashboard />
          )}
        </div>
      </main>
      {modal === 'new' && <CreateExercise selected={chosen} preset={focus} close={close} />}
      {modal === 'goal' && <Goal close={close} />}
      {modal === 'profiles' && <Profiles data={data} close={close} />}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {toast}
        </div>
      )}
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
