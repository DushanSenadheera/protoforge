import { readFile } from 'node:fs/promises'
import { send, type Handler } from './http.ts'
import { publicDir } from './paths.ts'

/** Only these build outputs are served. Request paths never reach the disk. */
const files = new Map([
  ['/', 'index.html'],
  ...[
    'index.html',
    'bench.html',
    'bench.js',
    'bench.css',
    'theme.js',
    'app.js',
    'worker.js',
    'style.css',
    'firmware.json',
  ].map((name): [string, string] => ['/' + name, name]),
])
const types: Record<string, string> = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
}
export const staticRoute: Handler = async (req, res) => {
  const name = files.get(req.url ?? '')
  if (!name) return send(res, 404)
  try {
    const content = await readFile(publicDir + name, 'utf8')
    send(res, 200, content, types[name.split('.')[1]])
  } catch {
    send(res, 404)
  }
}
