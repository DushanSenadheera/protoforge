import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('switches between board models', async (t) => {
  const { page, finish } = await openApp(t)
  await page.selectOption('.categories', 'Boards & tools')
  const choose = async (name) => page.click('[title="Add ' + name + '"]')
  const lit = (state) =>
    page.waitForSelector('[data-part=L1][data-lit=' + state + ']')
  for (const [name, macro] of [
    ['Arduino Uno Mini', 'UNO'],
    ['Arduino Uno WiFi', 'UNO_WIFI_DEV_ED'],
    ['Arduino Nano', 'NANO'],
  ]) {
    await page.selectOption('[aria-label="Board model"]', { label: name })
    await page.getByText('Code', { exact: true }).click()
    await page.fill(
      'textarea',
      '#ifndef ARDUINO_AVR_' +
        macro +
        '\n#error Wrong target\n#endif\nvoid setup(){pinMode(7,OUTPUT);digitalWrite(7,HIGH);}\nvoid loop(){}',
    )
    await page.click('.compile')
    await page.waitForSelector('.diagnostic', { timeout: 19000 })
    assert.match(await page.innerText('.diagnostic'), /Compiled for/)
    await page.click('.run')
    await lit(true)
  }
  await page.click('.stop')
  await page.click('[data-pin="uno.A7"]')
  await page.click('[data-pin="uno.5V"]')
  await page.fill(
    'textarea',
    'void setup(){pinMode(7,OUTPUT);digitalWrite(7,analogRead(A7)>1000);}\nvoid loop(){}',
  )
  await page.click('.compile')
  await page.waitForSelector('.diagnostic', { timeout: 19000 })
  await page.click('.run')
  await lit(true)
  await page.getByText('ESP32 GPIO example').click()
  for (const name of [
    'ESP32 DevKitC V4',
    'ESP32-C3 DevKitM-1',
    'ESP8266 D1 mini',
  ]) {
    await choose(name)
    await page.click('.run')
    await page.waitForSelector('.Running')
    assert.equal(await page.locator('[aria-label="IO34 mode"]').count(), 0)
    await page.selectOption('[aria-label="IO4 mode"]', '1')
    await lit(true)
    await page.locator('.readings').getByText('IO4 3.30 V').waitFor()
    await page.selectOption('[aria-label="IO4 mode"]', '0')
    await lit(false)
    await page.selectOption('[aria-label="IO4 mode"]', '1')
    await lit(true)
    await page.click('[title="Replay recorded inputs"]')
    await lit(true)
  }
  finish()
})
