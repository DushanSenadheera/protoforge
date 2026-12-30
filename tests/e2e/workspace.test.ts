import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('edits, saves and reopens a circuit', async (t) => {
  const { page, screenshot, finish } = await openApp(t, {
    width: 1350,
    height: 820,
    timeout: 3500,
  })
  const button = (name) =>
    page
      .locator('[title="' + name + '"]')
      .first()
      .click()
  const project = () =>
    page.evaluate(() => JSON.parse(localStorage['protoforge-v1']))
  const pin = (id) => page.locator('[data-pin="' + id + '"]').click()
  const run = async () => {
    await page.click('.run')
    await page.waitForFunction(() =>
      document.querySelector('.trace').textContent.includes('8.82 mA'),
    )
    await page.click('.run')
    await page.waitForSelector('.Paused')
    await button('Stop and reset')
  }
  const repository = page.getByTitle('Contribute on GitHub')
  assert.equal(
    await repository.getAttribute('href'),
    'https://github.com/DushanSenadheera/protoforge',
  )
  await page.waitForSelector('[data-pin="uno.D7"]')
  await page.waitForTimeout(200)
  await screenshot('desktop')
  await run()
  await button('New blank project')
  const area = await page.locator('.surface').boundingBox()
  for (const [name, x, y] of [
    ['Arduino Uno R3', 0.27, 0.47],
    ['Resistor', 0.66, 0.27],
    ['Red LED', 0.86, 0.49],
  ] as const) {
    await page
      .locator('[title="Add ' + name + '"]')
      .dragTo(page.locator('.surface'), {
        targetPosition: { x: area.width * x, y: area.height * y },
      })
  }
  const [u, r, l] = (await project()).parts
  assert.equal(u.kind, 'uno')
  await pin('uno.D7')
  await page.mouse.click(area.x + area.width * 0.4, area.y + area.height * 0.17)
  await pin(r.id + '.1')
  await pin(r.id + '.2')
  await pin(l.id + '.A')
  await pin(l.id + '.K')
  await pin('uno.GND')
  const built = await project()
  assert.equal(built.wires[0].bends.length, 1)
  await run()
  const badge = page.locator('[title="Actual size"]')
  const before = await badge.textContent()
  await button('Zoom in')
  assert.notEqual(await badge.textContent(), before)
  const led = page.locator('[data-part="' + l.id + '"] .art')
  const bounds = await led.boundingBox()
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    bounds.x + bounds.width / 2 - 50,
    bounds.y + bounds.height / 2 + 30,
    { steps: 6 },
  )
  await page.mouse.up()
  assert.notEqual((await project()).parts[2].x, l.x)
  assert.deepEqual((await project()).wires, built.wires)
  await button('Pan (Space)')
  const oldX = (await led.boundingBox()).x
  await page.mouse.move(area.x + 40, area.y + 60)
  await page.mouse.down()
  await page.mouse.move(area.x + 77, area.y + 60, { steps: 4 })
  await page.mouse.up()
  assert.ok(Math.abs((await led.boundingBox()).x - oldX - 37) < 1)
  await button('Select')
  await button('Fit circuit')
  await page.locator('.list button').nth(1).click()
  await button('Rotate (R)')
  assert.equal((await project()).parts[1].r, 1)
  await button('Delete')
  assert.equal((await project()).wires.length, 1)
  await button('Undo')
  await button('Redo')
  await button('Undo')
  await run()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button('Export project'),
  ])
  const path = await file.path()
  const saved = JSON.parse(readFileSync(path, 'utf8'))
  await button('New blank project')
  const input = page.locator('input[accept=".json"]')
  await input.setInputFiles({
    name: 'saved.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(saved)),
  })
  await page.waitForSelector('[data-pin="uno.D7"]')
  await page.reload()
  await page.waitForSelector('[data-pin="uno.D7"]')
  assert.deepEqual(await project(), saved)
  await run()
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  })
  await page.waitForSelector('[role=alert]')
  assert.deepEqual(await project(), saved)
  await page.fill('textarea', 'void loop(){}')
  await page.click('.run')
  await page
    .locator('[role=alert]')
    .filter({ hasText: /Source changed/ })
    .waitFor()
  const hex = page.locator('input[accept=".hex"]')
  await hex.setInputFiles({
    name: 'bad.hex',
    mimeType: 'text/plain',
    buffer: Buffer.from('garbage'),
  })
  await page
    .locator('[role=alert]')
    .filter({ hasText: /HEX record/ })
    .waitFor()
  await page.fill('textarea', saved.source)
  await hex.setInputFiles({
    name: 'blink.hex',
    mimeType: 'text/plain',
    buffer: Buffer.from(saved.hex),
  })
  await run()
  await page.setViewportSize({ width: 390, height: 780 })
  await page.reload()
  await page.waitForSelector('.tools')
  await screenshot('mobile')
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  finish()
})

test('opens a project saved under the previous product name', async (t) => {
  const { page, finish } = await openApp(t)
  await page.fill('.name', 'Older work')
  await page.waitForFunction(() =>
    localStorage['protoforge-v1']?.includes('Older work'),
  )
  await page.evaluate(() => {
    localStorage['pinfield-v1'] = localStorage['protoforge-v1']
    localStorage.removeItem('protoforge-v1')
  })
  await page.reload()
  assert.equal(await page.inputValue('.name'), 'Older work')
  await page.waitForFunction(() => 'protoforge-v1' in localStorage)
  finish()
})
