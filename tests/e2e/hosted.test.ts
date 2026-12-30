import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { startBrowser, startServer } from '../support/app.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const types = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
}

/** Serves dist/hosted like a static host, with the headers in netlify.toml. */
async function startHost(t) {
  execFileSync(process.execPath, [root + 'scripts/build-web.ts', '--hosted'])
  const config = await readFile(root + 'netlify.toml', 'utf8')
  const headers = Object.fromEntries(
    [
      ...config
        .split('[headers.values]')[1]
        .matchAll(/^\s*([\w-]+) = "(.*)"$/gm),
    ].map(([, name, value]) => [name, value]),
  )
  const server = createServer(async (req, res) => {
    const name = req.url === '/' ? 'index.html' : req.url.slice(1)
    try {
      if (!/^\w+\.\w+$/.test(name)) throw Error()
      const content = await readFile(root + 'dist/hosted/' + name)
      res.writeHead(200, {
        ...headers,
        'Content-Type': types[name.split('.')[1]],
      })
      res.end(content)
    } catch {
      res.writeHead(404, headers).end()
    }
  })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  t.after(() => server.close())
  const { port } = server.address() as AddressInfo
  return { base: `http://127.0.0.1:${port}`, headers }
}

test('the static build runs examples without server features', async (t) => {
  const { base, headers } = await startHost(t)
  const local = await fetch(await startServer(t))
  await local.text()
  assert.equal(Object.keys(headers).length, 4)
  for (const [name, value] of Object.entries(headers))
    assert.equal(local.headers.get(name), value, name)

  const page = await (await startBrowser(t)).newPage()
  page.setDefaultTimeout(4500)
  const problems: string[] = []
  const posts: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (m.text().includes('Content Security Policy')) problems.push(m.text())
  })
  page.on('request', (r) => {
    if (r.method() === 'POST') posts.push(r.url())
  })
  await page.goto(base)
  await page.waitForSelector('.surface')
  await page.getByText('Compiling is not available on this site').waitFor()
  assert.equal(await page.locator('.compile').count(), 0)

  await page.selectOption('.starter', 'room')
  await page.click('.run')
  await page.waitForFunction(
    () => document.querySelector('.telemetry strong')?.textContent === '23',
  )
  await page.selectOption('.starter', 'cloud')
  await page.click('.run')
  await page.waitForSelector('.Running')
  const wifi = page.locator('.wifi')
  assert.equal(await wifi.getByText('Connect locally').count(), 0)
  await wifi.getByText('Connect to cloud').click()
  await wifi.getByText(/Use an HTTPS/).waitFor()
  assert.deepEqual(posts, [])
  assert.deepEqual(problems, [])
})
