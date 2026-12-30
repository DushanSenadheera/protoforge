import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { homedir } from 'node:os'
import type { TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer, HOST } from '../../apps/server/src/server.ts'

const screenshots = fileURLToPath(
  new URL('../../dist/screenshots/', import.meta.url),
)
/** CHROME_BIN, then the recorded revision, then Playwright's own download. */
function executablePath() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN
  const recorded =
    homedir() +
    '/Library/Caches/ms-playwright/chromium_headless_shell-1181/chrome-mac/headless_shell'
  return existsSync(recorded) ? recorded : undefined
}

export async function startServer(t: TestContext) {
  process.env.PROTOFORGE_LOCAL_BUILD = '1'
  const server = createServer()
  await new Promise<void>((ok, fail) =>
    server.once('error', fail).listen(0, HOST, ok),
  )
  t.after(() => server.close())
  return `http://${HOST}:${(server.address() as AddressInfo).port}`
}
export async function startBrowser(t: TestContext) {
  const browser = await chromium.launch({ executablePath: executablePath() })
  t.after(() => browser.close())
  return browser
}
/** Opens the editor in a fresh profile. Page errors fail through `finish`. */
export async function openApp(
  t: TestContext,
  { width = 1440, height = 900, timeout = 4500 } = {},
) {
  const base = await startServer(t)
  const browser = await startBrowser(t)
  const page = await browser.newPage({ viewport: { width, height } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(timeout)
  await page.goto(base)
  await page.waitForSelector('.surface')
  await mkdir(screenshots, { recursive: true })
  return {
    base,
    page,
    screenshot: (name: string) =>
      page.screenshot({ path: screenshots + name + '.png' }),
    finish: () => assert.deepEqual(errors, []),
  }
}
