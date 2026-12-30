import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('runs beginner projects and the Wi-Fi gateway', async (t) => {
  const { page, finish } = await openApp(t)
  for (const [id, initial, key, expected] of [
    ['room', '23,55', 'End', '100,55'],
    ['alarm', '0,0', null, '1,1'],
    ['night', '70,0', 'Home', '0,1'],
    ['garden', '35,0', 'Home', '0,1'],
    ['flood', '0,60,0', 'End', '100,60,1'],
    ['parking', '80,0', 'Home', '2,1'],
  ]) {
    await page.selectOption('.starter', id)
    await page.click('.run')
    const check = async (values) =>
      page.waitForFunction(
        (values) =>
          Array.from(
            document.querySelectorAll('.telemetry strong'),
            (el) => el.textContent,
          ).join(',') === values,
        values,
      )
    await check(initial)
    if (key) await page.locator('.inspect input[type=range]').press(key)
    else await page.getByText('Simulate motion').click()
    await check(expected)
    if (id !== 'room')
      await page
        .locator('[data-part=Output]')
        .getByText('ON', { exact: true })
        .waitFor()
  }

  const posts = []
  page.on('request', (r) => {
    if (r.url().endsWith('/telemetry')) posts.push(r.postDataJSON())
  })
  await page.selectOption('.starter', 'cloud')
  await page.click('.run')
  await page.waitForSelector('.Running')
  const wifi = page.locator('.wifi')
  const lamp = (state) =>
    page
      .locator('[data-part=Output]')
      .getByText(state, { exact: true })
      .waitFor()
  const endpoint = page.getByLabel('HTTPS webhook')
  await endpoint.fill('http://insecure.invalid/')
  await wifi.getByText('Connect to cloud').click()
  await wifi.getByText(/Use an HTTPS/).waitFor()
  assert.equal(posts.length, 0)
  await endpoint.fill('')
  await wifi.getByText('Connect locally').click()
  await wifi.getByText(/HTTP 204/).waitFor()
  assert.equal(posts[0].readings.Temperature, 23)
  await lamp('ON')
  await wifi.getByText('Disconnect').click()
  await lamp('OFF')
  let remote = 0
  await page.route('https://cloud.invalid/telemetry', (route) => {
    remote++
    return route.fulfill({
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'X-Protoforge-Command',
        'X-Protoforge-Command': '1',
      },
      body: '',
    })
  })
  await endpoint.fill('https://cloud.invalid/telemetry')
  await wifi.getByText('Connect to cloud').click()
  await wifi.getByText(/HTTP 200 1/).waitFor()
  await lamp('ON')
  await page.getByRole('button', { name: 'Serial', exact: true }).click()
  await page
    .locator('.trace')
    .getByText(/Reply: HTTP 200 1/)
    .first()
    .waitFor()
  await page.click('[title="Replay recorded inputs"]')
  const count = posts.length
  await page
    .locator('.trace')
    .getByText(/Reply: HTTP 200 1/)
    .first()
    .waitFor({ timeout: 8000 })
  assert.equal(posts.length, count)
  assert.equal(remote, 1)
  assert.ok(
    !(await page.evaluate(() =>
      JSON.stringify(localStorage).includes('cloud.invalid'),
    )),
  )
  finish()
})
