import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compile } from '../../apps/server/src/compiler.ts'
import { openApp } from '../support/app.ts'

test('the content policy blocks code that is not bundled', async (t) => {
  const { base, page, finish } = await openApp(t)
  const response = await fetch(base)
  await response.text()
  assert.match(
    response.headers.get('content-security-policy') ?? '',
    /script-src 'self';/,
  )
  const blocked = await page.evaluate(async () => {
    const violation = new Promise<string>((ok) =>
      document.addEventListener(
        'securitypolicyviolation',
        (e) => ok(e.effectiveDirective),
        { once: true },
      ),
    )
    const script = document.createElement('script')
    script.textContent = 'document.title = "injected"'
    document.head.append(script)
    return { directive: await violation, title: document.title }
  })
  assert.equal(blocked.directive, 'script-src-elem')
  assert.notEqual(blocked.title, 'injected')
  finish()
})
test('neither page violates the content policy', async (t) => {
  const { base, page, finish } = await openApp(t)
  const violations: string[] = []
  page.on('console', (m) => {
    if (m.text().includes('Content Security Policy')) violations.push(m.text())
  })
  for (const path of ['/', '/bench.html']) {
    await page.goto(base + path)
    await page.waitForSelector(path === '/' ? '.surface' : '#run:enabled')
  }
  assert.deepEqual(violations, [])
  finish()
})
test('the compiler limits file size and hides host files', async () => {
  const sketch = 'void setup(){}\nvoid loop(){}\n'
  // The section is discarded at link time, so only the file limit rejects it.
  const fill = (bytes: number) =>
    `${sketch}asm(".section .fill\\n.space ${bytes}\\n.text");`
  await compile(fill(1_000_000))
  await assert.rejects(compile(fill(64_000_000)))
  await assert.rejects(
    compile(`#include "${process.cwd()}/package.json"\n${sketch}`),
    /not permitted/,
  )
})
