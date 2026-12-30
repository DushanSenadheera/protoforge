import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { request } from 'node:http'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { avrBoards, flash, isAVR } from '@protoforge/core'

// A separate project and port, so a running editor is left alone.
const port = process.env.PROTOFORGE_TEST_PORT ?? '4199'
const base = 'http://127.0.0.1:' + port
const docker = (...args: string[]) =>
  execFileSync('docker', ['compose', '-p', 'protoforge-test', ...args], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    env: { ...process.env, PORT: port },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
const inside = (code: string) =>
  docker('exec', '-T', 'app', 'node', '-e', code).trim()
const sketch = 'void setup(){}\nvoid loop(){}\n'
const compile = (source: string, board = 'uno', signal?: AbortSignal) =>
  fetch(base + '/compile', {
    method: 'POST',
    signal,
    headers: {
      origin: base,
      'content-type': 'text/plain;charset=UTF-8',
      'x-protoforge': 'compile',
      'x-protoforge-board': board,
    },
    body: source,
  })

before(() => docker('up', '--detach', '--wait', '--wait-timeout', '60'))
after(() => docker('down', '--timeout', '5'))

test('serves the editor and example firmware', async () => {
  for (const path of ['/', '/app.js', '/worker.js', '/style.css'])
    assert.equal((await fetch(base + path)).status, 200, path)
  const { artifacts } = await (await fetch(base + '/firmware.json')).json()
  assert.ok(Object.keys(artifacts).length > 2)
})
test('rejects other hosts and origins', async () => {
  const status = await new Promise((ok, fail) =>
    request(base, { headers: { host: 'example.invalid' } }, (res) => {
      res.resume()
      ok(res.statusCode)
    })
      .on('error', fail)
      .end(),
  )
  assert.equal(status, 403)
  const foreign = await fetch(base + '/compile', { method: 'POST', body: 'x' })
  assert.equal(foreign.status, 403)
})
test('compiles for every AVR board and reports errors', async () => {
  for (const board of Object.keys(avrBoards).filter(isAVR)) {
    const res = await compile(sketch, board)
    const text = await res.text()
    assert.equal(res.status, 200, text)
    flash(text, avrBoards[board].limit)
  }
  const failed = await compile('void setup(){ invalid; }\nvoid loop(){}')
  assert.equal(failed.status, 422)
  assert.match(await failed.text(), /error:/)
})
test('limits compiler output and cleans up', async () => {
  const fill = (bytes: number) =>
    `${sketch}asm(".section .fill\\n.space ${bytes}\\n.text");`
  assert.equal((await compile(fill(1_000_000))).status, 200)
  assert.equal((await compile(fill(64_000_000))).status, 422)
  const left = inside(
    "console.log(fs.readdirSync('/tmp').filter((f) => f.startsWith('protoforge-')).length)",
  )
  assert.equal(left, '0')
})
test('runs without privileges, writable code or internet access', () => {
  const status = inside(
    "console.log(process.getuid(), fs.readFileSync('/proc/1/status', 'utf8'))",
  )
  assert.match(status, /^1000 /)
  assert.match(status, /CapEff:\s+0{16}\n/)
  assert.match(status, /CapBnd:\s+0{16}\n/)
  assert.match(status, /NoNewPrivs:\s+1\n/)
  assert.match(
    inside(
      "try { fs.writeFileSync('/app/x', ''); console.log('written') } catch (e) { console.log(e.code) }",
    ),
    /EROFS|EACCES/,
  )
  // An IP address, so failing name resolution cannot pass the test.
  assert.equal(
    inside(
      "const s = net.connect({ host: '1.1.1.1', port: 443, timeout: 3000 }); const end = (r) => { console.log(r); process.exit() }; s.on('connect', () => end('connected')).on('timeout', () => end('blocked')).on('error', () => end('blocked'))",
    ),
    'blocked',
  )
})
test('a closed connection cancels the build', async () => {
  const controller = new AbortController()
  const pending = compile(sketch, 'uno', controller.signal)
  setTimeout(() => controller.abort(), 150)
  await assert.rejects(pending, { name: 'AbortError' })
  // The server runs one build at a time, so this fails if the first continues.
  await new Promise((done) => setTimeout(done, 200))
  assert.equal((await compile(sketch)).status, 200)
})
test('is published on loopback only and stops cleanly', () => {
  assert.equal(docker('port', 'gateway', port).trim(), '127.0.0.1:' + port)
  docker('stop', '--timeout', '8')
  const states = docker('ps', '--all', '--format', 'json').trim().split('\n')
  assert.equal(states.length, 2)
  // 137 would mean Docker had to kill it.
  for (const state of states) assert.equal(JSON.parse(state).ExitCode, 0)
})
