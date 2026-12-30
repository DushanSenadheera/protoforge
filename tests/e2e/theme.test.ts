import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openApp } from '../support/app.ts'

test('follows the system theme until the user chooses one', async (t) => {
  const { page, screenshot, finish } = await openApp(t)
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const light = 'rgb(255, 255, 255)'
  const dark = 'rgb(23, 28, 39)'
  const toDark = page.getByTitle('Switch to dark theme')
  const toLight = page.getByTitle('Switch to light theme')

  await toDark.waitFor()
  assert.equal(await background(), light)
  await page.emulateMedia({ colorScheme: 'dark' })
  await toLight.waitFor()
  assert.equal(await background(), dark)

  await toLight.click()
  await toDark.waitFor()
  assert.equal(await background(), light)
  await page.reload()
  await toDark.waitFor()
  assert.equal(await background(), light)

  await page.emulateMedia({ colorScheme: 'light' })
  await toDark.click()
  await page.reload()
  await toLight.waitFor()
  assert.equal(await background(), dark)
  await screenshot('dark')
  finish()
})
