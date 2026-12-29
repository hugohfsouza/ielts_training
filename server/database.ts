import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { bank } from '../content/bank.ts'
import { criteria, objective, points, types } from '../shared/domain.ts'
import type { Attempt, Breakdown, Entry, Grade, Mark, Material, Settings, Skill } from '../shared/domain.ts'
import { defaults } from './config.ts'
import { UserError } from './errors.ts'
import { validateMaterial } from './validation.ts'

const entryFields = 'id, title, skill, part, points, source, created'
const attempts = `SELECT a.id, a.exercise_id AS exerciseId, e.skill, e.part, e.title,
  a.date, a.seconds, a.target, a.band, a.raw, e.points AS total
  FROM attempts a JOIN exercises e ON a.exercise_id=e.id`
type Result = { marks?: Mark[]; grade?: Grade; essay?: string; reviewer?: string }

export class Store {
  db: DatabaseSync
  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, settings TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, skill TEXT NOT NULL, part INTEGER NOT NULL,
        points INTEGER NOT NULL, source TEXT NOT NULL, created INTEGER NOT NULL, material TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS attempts (
        id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id),
        exercise_id TEXT NOT NULL REFERENCES exercises(id), date INTEGER NOT NULL,
        seconds INTEGER NOT NULL, target INTEGER NOT NULL, raw INTEGER,
        band REAL, result TEXT NOT NULL, wav BLOB
      );
      CREATE INDEX IF NOT EXISTS by_student ON attempts(profile_id,date DESC);
      CREATE INDEX IF NOT EXISTS by_skill ON exercises(skill,created DESC);
    `)
    this.db.prepare('INSERT OR IGNORE INTO profiles VALUES (?,?)').run('default', JSON.stringify(defaults))
    bank.forEach(({ id, skill, part, ...material }, index) =>
      this.add(skill, part, validateMaterial(material, skill), 'Bandly', id, -index),
    )
  }
  profiles() {
    return this.db.prepare("SELECT id, json_extract(settings,'$.name') AS name FROM profiles").all()
  }
  settings(id: string): Settings {
    const profile = this.db.prepare('SELECT settings FROM profiles WHERE id=?').get(id)
    if (!profile) throw new UserError('Perfil não encontrado.', 404)
    return JSON.parse(String(profile.settings))
  }
  save(settings: Settings, id: string = randomUUID()) {
    this.db
      .prepare(
        `INSERT INTO profiles (id, settings) VALUES (?,?)
      ON CONFLICT(id) DO UPDATE SET settings=excluded.settings`,
      )
      .run(id, JSON.stringify(settings))
    return id
  }
  add(
    skill: Skill,
    part: number,
    material: Material,
    source: string,
    id: string = randomUUID(),
    created = Date.now(),
  ) {
    const entry = {
      id,
      title: material.title,
      skill,
      part,
      points: points(material.questions),
      source,
      created,
    }
    this.db
      .prepare('INSERT OR IGNORE INTO exercises VALUES (?,?,?,?,?,?,?,?)')
      .run(id, material.title, skill, part, entry.points, source, created, JSON.stringify(material))
    return entry
  }
  list() {
    return this.db.prepare('SELECT ' + entryFields + ' FROM exercises ORDER BY created DESC').all() as Entry[]
  }
  exercise(id: string) {
    const row = this.db.prepare('SELECT ' + entryFields + ',material FROM exercises WHERE id=?').get(id)
    if (!row) throw new UserError('Exercício não encontrado.', 404)
    const { material, ...entry } = row
    return { entry: entry as Entry, material: JSON.parse(String(material)) as Material }
  }
  history(profile: string) {
    return this.db.prepare(attempts + ' WHERE a.profile_id=? ORDER BY a.date DESC').all(profile) as Attempt[]
  }
  breakdown(profile: string, skill: Skill) {
    // Keep the recording and essay out of the aggregate, even for very long answers.
    const recent = this.db
      .prepare(
        `SELECT e.part, json_extract(a.result,'$.marks') AS marks,
      json_extract(a.result,'$.grade.criteria') AS ratings
      FROM attempts a JOIN exercises e ON a.exercise_id=e.id
      WHERE a.profile_id=? AND e.skill=? AND a.band IS NOT NULL ORDER BY a.date DESC LIMIT 5`,
      )
      .all(profile, skill)
    const totals = new Map<string, Breakdown>()
    const accumulate = (item: Breakdown) => {
      const prev = totals.get(item.label)
      if (!prev) totals.set(item.label, item)
      else {
        prev.value += item.value
        prev.total += item.total
      }
    }
    for (const row of recent) {
      const part = Number(row.part)
      if (objective(skill)) {
        const marks: Mark[] = JSON.parse(String(row.marks))
        for (const m of marks)
          accumulate({ part, kind: m.kind, label: types[m.kind], value: m.points, total: m.total })
      } else {
        const labels = criteria(skill, part)
        const ratings: Grade['criteria'] = JSON.parse(String(row.ratings))
        ratings.forEach(({ score }, i) =>
          accumulate({ part, criterion: labels[i], label: labels[i], value: score, total: 9 }),
        )
      }
    }
    return [...totals.values()].sort((a, b) => a.value / a.total - b.value / b.total)
  }
  attempt(profile: string, id: string) {
    const attempt = this.db.prepare(attempts + ' WHERE a.profile_id=? AND a.id=?').get(profile, id)
    if (!attempt) throw new UserError('Tentativa não encontrada.', 404)
    return attempt as Attempt
  }
  result(id: string, profile: string): Result {
    const row = this.db.prepare('SELECT result FROM attempts WHERE id=? AND profile_id=?').get(id, profile)
    if (!row) throw new UserError('Resposta não encontrada.', 404)
    return JSON.parse(String(row.result))
  }
  recording(profile: string, id: string) {
    const row = this.db.prepare('SELECT wav FROM attempts WHERE id=? AND profile_id=?').get(id, profile)
    if (!row?.wav) throw new UserError('Gravação não encontrada.', 404)
    return Buffer.from(row.wav as Uint8Array)
  }
  record(
    profile: string,
    entry: Entry,
    id: string,
    seconds: number,
    target: number,
    result: Result,
    raw: number | null,
    band: number | null,
    wav?: Buffer,
  ) {
    this.db
      .prepare('INSERT OR IGNORE INTO attempts VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, profile, entry.id, Date.now(), seconds, target, raw, band, JSON.stringify(result), wav || null)
    const saved = this.attempt(profile, id)
    if (saved.exerciseId !== entry.id) throw new UserError('Identificador de tentativa já utilizado.')
    return saved
  }
  saveGrade(profile: string, id: string, band: number, result: Result) {
    this.db
      .prepare('UPDATE attempts SET band=?, result=? WHERE id=? AND profile_id=? AND band IS NULL')
      .run(band, JSON.stringify(result), id, profile)
  }
}
