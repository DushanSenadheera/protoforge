// @ts-nocheck The body runs inside the bench page, against its globals.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { test } from 'node:test'
import { startBrowser, startServer } from '../support/app.ts'

const manifest = JSON.parse(readFileSync('dist/web/firmware.json', 'utf8'))
for (const a of Object.values(manifest.artifacts)) delete a.hex

test('repeats firmware runs exactly in the browser', async (t) => {
  const base = await startServer(t)
  const browser = await startBrowser(t)
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  page.on('response', (r) => {
    if (!r.ok()) console.error(r.status(), r.url())
  })
  await page.goto(base + '/bench.html')
  const cdp = await browser.newBrowserCDPSession()
  let peakKiB = 0
  const sampler = setInterval(async () => {
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
    const rss = execFileSync(
      'ps',
      ['-o', 'rss=', '-p', processInfo.map((p) => p.id).join(',')],
      { encoding: 'utf8' },
    )
    peakKiB = Math.max(
      peakKiB,
      rss
        .trim()
        .split(/\s+/)
        .reduce((sum, x) => sum + Number(x), 0),
    )
  }, 100)
  t.after(() => clearInterval(sampler))
  const result = await page.evaluate(async () => {
    async function run({
      pin = 7,
      wire = 'D7',
      edit = () => {},
      batch = 50000,
      end = 100000,
      corrupt = false,
      pauses = 0,
      renderHz = 0,
    } = {}) {
      const c = circuit(wire)
      edit(c)
      const hex = firmware[pin].hex
      const w = new Worker('/worker.js', { type: 'module' })
      const edges = [],
        times = []
      const start = performance.now()
      let t
      return new Promise((resolve, reject) => {
        const render =
          renderHz &&
          setInterval(() => {
            document.querySelector('i').className = edges.at(-1)?.on
              ? 'live'
              : ''
          }, 1000 / renderHz)
        const timer = setTimeout(() => {
          w.terminate()
          reject(Error('worker timeout'))
        }, 60000)
        w.onerror = (e) => reject(Error(e.message || 'Worker load failed'))
        function pause() {
          t = performance.now()
          w.postMessage('pause')
        }
        w.onmessage = ({ data: d }) => {
          if (d.type === 'edge') {
            edges.push(d)
            if (edges.length === 1 && pauses) pause()
          } else if (d.type === 'paused') {
            times.push(performance.now() - t)
            w.postMessage('resume')
            if (times.length < pauses) pause()
          } else {
            clearInterval(render)
            clearTimeout(timer)
            w.terminate()
            resolve({ edges, times, ms: performance.now() - start, ...d })
          }
        }
        w.postMessage({
          hex: corrupt ? hex.replace(':10', ':11') : hex,
          circuit: c,
          batch,
          end,
        })
      })
    }
    const long = []
    for (const batch of [50000, 12345, 200000])
      long.push(
        await run({ batch, end: 84000000, renderHz: [0, 15, 60][long.length] }),
      )
    return {
      long,
      other: await run({ pin: 8 }),
      rewired: await run({ pin: 8, wire: 'D8' }),
      open: await run({ wire: 'Open' }),
      reverse: await run({
        edit: (c) => {
          c.wires[0][1] = 'l.K'
          c.wires[1][0] = 'l.A'
        },
      }),
      resistance: await run({ edit: (c) => (c.parts.r = 1000) }),
      sink: await run({
        edit: (c) => {
          c.wires[1][1] = 'uno.D7'
          c.wires[2][0] = 'uno.5V'
        },
      }),
      short: await run({ edit: (c) => c.wires.push(['uno.GND', 'uno.5V']) }),
      branch: await run({
        edit: (c) => {
          c.parts.x = 10
          c.wires.push(['x.1', 'r.2'])
        },
      }),
      bad: await run({ corrupt: true }),
      pause: await run({ pauses: 30, end: 8000000 }),
    }
  })
  // Finish sampling first. A late sample would fail while the browser closes.
  clearInterval(sampler)
  await cdp.detach()
  const {
    long,
    other,
    rewired,
    open,
    reverse,
    resistance,
    sink,
    short,
    branch,
    bad,
    pause,
  } = result
  const edges = long[0].edges
  for (const r of long) {
    assert.equal(r.type, 'done')
    assert.deepEqual(r.edges, edges)
  }
  const seq = edges.slice(edges.findIndex((e) => e.on))
  assert.equal(seq.length, 11)
  seq.forEach((e, i) => {
    assert.equal(e.on, i % 2 === 0)
    if (i) assert.ok(Math.abs(e.cycle - seq[i - 1].cycle - 8000000) < 80000)
  })
  for (const r of [other, open, reverse, rewired, resistance, sink])
    assert.equal(r.type, 'done')
  for (const r of [other, open, reverse])
    assert.ok(r.edges.every((e) => e.mA === 0))
  assert.ok(Math.abs(rewired.edges.at(-1).mA - 3000 / 340) < 1e-8)
  assert.ok(Math.abs(resistance.edges.at(-1).mA - 3000 / 1010) < 1e-8)
  assert.ok(sink.edges.some((e) => e.on) && !sink.edges.at(-1).on)
  assert.match(short.message, /Short/)
  assert.equal(branch.type, 'done')
  assert.ok(Math.abs(branch.edges.at(-1).mA - 3000 / 340) < 1e-8)
  assert.match(bad.message, /checksum/)
  assert.equal(pause.times.length, 30)
  await page.click('#run')
  await page.waitForFunction(() =>
    document.querySelector('pre').textContent.includes('Complete'),
  )
  assert.equal(await page.textContent('#state'), 'ON')
  const report = {
    peakKiB,
    manifest,
    browser: browser.version(),
    node: process.version,
    ms: long.map((r) => r.ms),
    p95: pause.times.sort((a, b) => a - b)[28],
    edges,
  }
  writeFileSync('dist/report.json', JSON.stringify(report, null, 2))
})
