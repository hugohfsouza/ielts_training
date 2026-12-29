import express from 'express'
import { resolve, join } from 'node:path'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { application } from './app.ts'
import { Store } from './database.ts'
import { Speech } from './speech.ts'

const dir = resolve(process.env.BANDLY_DATA || 'data')
mkdirSync(dir, { recursive: true })
const db = new Store(join(dir, 'bandly.sqlite'))
const app = application(db, new Speech(dir))
const http = createServer(app)
if (process.argv.includes('--dev')) {
  const vite = await import('vite')
  const dev = await vite.createServer({
    root: resolve('web'),
    server: { middlewareMode: true, hmr: { server: http }, fs: { allow: [process.cwd()] } },
  })
  app.use(dev.middlewares)
} else {
  app.use(express.static(resolve('web/dist')))
}
const port = Number(process.env.PORT || 4173)
http.listen(port, '127.0.0.1', () => console.log('Bandly · http://127.0.0.1:' + port))
