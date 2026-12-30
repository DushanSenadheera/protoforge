import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('colors code and keeps it aligned with the textarea', async (t) => {
  const { page, screenshot, finish } = await openApp(t)
  const source = page.getByLabel('Sketch source')
  const color = (kind: string) =>
    page
      .locator('.token-' + kind)
      .first()
      .evaluate((e) => getComputedStyle(e).color)
  await screenshot('editor')
  assert.equal(
    await page.locator('.token-function').first().textContent(),
    'setup',
  )
  assert.notEqual(await color('function'), await color('keyword'))

  const text =
    '/* notes\n' +
    Array.from(
      { length: 200 },
      (_, i) => `\tint v${i} = ${i}; // ${'wide '.repeat(30)}`,
    ).join('\n') +
    '\n*/ int last;\n'
  await source.fill(text)
  assert.equal(await page.locator('.highlight').textContent(), text + '\n')
  assert.equal(await page.locator('.highlight .token-type').count(), 1)

  const metrics = await source.evaluate(async (area: HTMLTextAreaElement) => {
    area.scrollTo(area.scrollWidth, area.scrollHeight)
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)))
    const code = document.querySelector('.highlight code')!
    const range = document.createRange()
    range.selectNodeContents(code)
    const from = area.getBoundingClientRect()
    const box = code.getBoundingClientRect()
    const gutter = document
      .querySelector('.gutter code')!
      .getBoundingClientRect()
    return {
      x: from.left + 9 - box.left - area.scrollLeft,
      y: from.top + 14 - box.top - area.scrollTop,
      gutter: gutter.top - box.top,
      // Chromium leaves the right padding out of a textarea's scroll width.
      width: range.getBoundingClientRect().width + 9 - area.scrollWidth,
      scrolled: area.scrollLeft > 0 && area.scrollTop > 0,
    }
  })
  assert.ok(metrics.scrolled)
  for (const offset of [metrics.x, metrics.y, metrics.gutter, metrics.width])
    assert.ok(Math.abs(offset) <= 1, JSON.stringify(metrics))
  finish()
})
