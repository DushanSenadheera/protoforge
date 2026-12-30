import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('averages PWM and solves a breadboard circuit', async (t) => {
  const { page, screenshot, finish } = await openApp(t, { timeout: 4000 })
  await page.getByText('RGB mixer example').click()
  await page.click('.run')
  await page.waitForTimeout(550)
  await screenshot('mixer')
  const channels = async () =>
    (await page.getAttribute('[data-part=L1]', 'data-channels'))
      .split(' ')
      .map(Number)
  const [r, g, b] = await channels()
  assert.ok(r > 3 && r < 5.5 && g > 6 && b > 2 && b < 4)
  async function drag(target, dy) {
    const q = await page.locator('.surface ' + target).boundingBox()
    const x = q.x + q.width / 2,
      y = q.y + q.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + dy, { steps: 5 })
    await page.mouse.up()
  }
  await drag('[data-adjust=pot]', 85)
  await page.waitForFunction(
    () =>
      document.querySelector('[data-part=L1]').getAttribute('data-channels') ===
      '8.824 0.000 0.000',
  )
  await page.click('.surface [data-reset]')
  await page.waitForFunction(
    () =>
      document.querySelector('.surface [data-indicator=L][data-on=true]') !==
      null,
  )
  const part = (kind, id, x, y, value?) => ({
    kind,
    id,
    x,
    y,
    r: 0,
    ohms: 330,
    value,
  })
  const design = {
    name: 'Powered breadboard',
    version: 1,
    hex: '',
    source: '',
    built: '',
    parts: [
      part('supply', 'Plus', -240, -100),
      part('slide', 'S', -70, -120, 0),
      part('breadboard', 'BB', -120, 80),
      part('resistor', 'R', 120, -105),
      part('led', 'D', 270, -50),
      part('ground', 'Minus', 270, 150),
      part('ldr', 'Light', 85, 92, 100),
      part('ntc', 'Temp', 180, 92, 25),
    ],
    wires: [
      ['Plus.5V', 'S.C'],
      ['S.B', 'BB.A14'],
      ['BB.E14', 'R.1'],
      ['R.2', 'D.A'],
      ['D.K', 'Minus.GND'],
    ].map(([a, b], i) => ({ id: 'J' + i, a, b, bends: [] })),
  }
  await page.locator('input[accept=".json"]').setInputFiles({
    name: 'dc.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(design)),
  })
  await page.waitForSelector('[data-part=BB]')
  await page.click('.run')
  await page.waitForSelector('.Running')
  assert.equal(await page.getAttribute('[data-part=D]', 'data-lit'), 'false')
  await page.click('[data-part=S] [data-adjust=slide]')
  await page.waitForSelector('[data-part=D][data-lit=true]')
  await page.locator('.list button').nth(3).click()
  assert.match(await page.textContent('.measure'), /8.824 mA/)
  assert.match(await page.textContent('.measure'), /25.69 mW/)
  await page.hover('[data-pin="BB.C14"]')
  assert.match(await page.textContent('.hint'), /5.000 V/)
  await screenshot('breadboard')
  await drag('[data-adjust=ldr]', -28)
  await page.waitForFunction(() =>
    document.querySelector('[data-part=Light]').textContent.includes('300 lx'),
  )
  await drag('[data-adjust=ntc]', -35)
  await page.waitForFunction(() =>
    document.querySelector('[data-part=Temp]').textContent.includes('55°C'),
  )
  await page.click('[title="Stop and reset"]')
  await page.locator('[data-wire=J4]').click()
  await page.locator('[data-wire=J4]').dblclick()
  await page.waitForSelector('[data-bend="0"]')
  await drag('[data-bend="0"]', -15)
  await page.click('.swatches [title="Blue"]')
  await page.reload()
  await page.waitForSelector('[data-wire=J4]')
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage['protoforge-v1']).wires[4].color,
    ),
    '#2785d6',
  )
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage['protoforge-v1']).wires[4].bends.length,
    ),
    1,
  )
  await page.getByText('RGB mixer example').click()
  await page.locator('.list button').nth(1).click()
  const ohms = page.locator('input[type=number]')
  await ohms.fill('100')
  await ohms.press('Enter')
  await page.click('.run')
  await page
    .locator('[role=alert]')
    .filter({ hasText: /LED peak 27.3 mA/ })
    .waitFor()
  finish()
})
