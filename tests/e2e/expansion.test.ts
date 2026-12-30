import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('moves a servo and switches a motor', async (t) => {
  const { page, screenshot, finish } = await openApp(t)
  for (const name of [
    'Micro servo',
    'DC gearmotor',
    'Joystick',
    '5 V relay',
    'Tilt switch',
    'Reed switch',
    'Force sensor',
    'Logic probe',
    'Ammeter',
    '7-segment',
  ]) {
    await page.click('[title="Add ' + name + '"]')
    assert.equal(await page.textContent('.inspect h3'), name)
  }
  await page.getByText('Joystick servo example').click()
  await page.click('.run')
  await page.waitForSelector('.Running')
  const stick = page.locator('.surface [data-stick]')
  const q = await stick.boundingBox()
  await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2)
  await page.mouse.down()
  await page.mouse.move(q.x + q.width + 35, q.y + q.height / 2, { steps: 4 })
  await page.waitForFunction(
    () =>
      Number(
        document.querySelector<SVGElement>('.surface [data-angle]').dataset
          .angle,
      ) > 170,
  )
  await screenshot('servo')
  await page.mouse.up()
  await page.waitForFunction(
    () =>
      Math.abs(
        Number(
          document.querySelector<SVGElement>('.surface [data-angle]').dataset
            .angle,
        ) - 90,
      ) < 5,
  )
  await page.getByText('Magnetic motor example').click()
  await page.click('.run')
  await page.waitForSelector('.Running')
  await page.click('.surface [data-adjust=reed]')
  await page.waitForTimeout(240)
  await screenshot('relay')
  assert.match(await page.textContent('[data-part=I]'), /99.80 mA/)
  assert.ok(
    Number(await page.getAttribute('.surface [data-angle]', 'data-angle')) > 0,
  )
  await page.click('.surface [data-adjust=reed]')
  await page.waitForFunction(() =>
    document.querySelector('[data-part=I]').textContent.includes('0.00 mA'),
  )
  finish()
})
