import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('finds parts and replays analog input', async (t) => {
  const { page, screenshot, finish } = await openApp(t, {
    width: 1380,
    height: 850,
  })
  await page.waitForSelector('.tiles')
  assert.equal(await page.locator('.tiles button').count(), 41)
  await page.selectOption('.categories', 'Inputs')
  assert.equal(await page.locator('.tiles button').count(), 17)
  await page.fill('.search input', 'light')
  assert.equal(
    await page
      .locator('.tiles [aria-label=Photoresistor]')
      .getAttribute('aria-label'),
    'Photoresistor',
  )
  await page.fill('.search input', '')
  await page.selectOption('.categories', 'All parts')
  for (const name of [
    'Photoresistor',
    'Thermistor',
    'Diode',
    'Slide switch',
    'RGB LED',
    'Ground',
    '5 V terminal',
    'Potentiometer',
    'Voltmeter',
  ]) {
    await page.click('[title="Add ' + name + '"]')
    assert.equal(await page.textContent('.inspect h3'), name)
  }
  await page.reload()
  await page.waitForSelector('.list')
  assert.equal(await page.locator('.list button').count(), 12)
  await page.getByText('Analog dial example').click()
  await page.click('.run')
  const trace = page.locator('.trace')
  await trace.getByText(/A0 = 51[12]/).waitFor()
  const meter = page.locator('[data-part=V1]')
  assert.match(await meter.textContent(), /2.500 V/)
  await screenshot('analog')
  const slider = page.getByRole('slider', { name: 'Wiper' })
  await slider.press('End')
  await trace.getByText(/A0 = 1023/).waitFor()
  assert.match(await meter.textContent(), /5.000 V/)
  await slider.press('Home')
  await trace.getByText(/A0 = 0/).waitFor()
  assert.match(await meter.textContent(), /0.000 V/)
  const recorded = await trace.textContent()
  await page.reload()
  await page.getByRole('button', { name: 'Serial', exact: true }).click()
  await page.click('[title="Replay recorded inputs"]')
  await page.waitForFunction(
    (t) => document.querySelector('.trace').textContent === t,
    recorded,
  )
  finish()
})
