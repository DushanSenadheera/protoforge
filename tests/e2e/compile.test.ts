import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compile } from '../../apps/server/src/compiler.ts'
import { openApp, startServer } from '../support/app.ts'

test('rejects foreign requests and invalid sketches', async (t) => {
  const base = await startServer(t)
  assert.equal(
    (await fetch(base + '/compile', { method: 'POST', body: 'void setup(){}' }))
      .status,
    403,
  )
  assert.equal(
    (
      await fetch(base + '/compile', {
        method: 'POST',
        headers: {
          origin: 'http://example.invalid',
          'x-protoforge': 'compile',
        },
        body: 'test',
      })
    ).status,
    403,
  )
  await assert.rejects(compile('x'.repeat(65537)), /65536/)
  const aborted = new AbortController()
  aborted.abort()
  await assert.rejects(compile('void setup(){}', aborted.signal), /cancelled/)
  for (const path of [
    '../evil.cpp',
    '/tmp/x.h',
    'src/../evil.cpp',
    'src\\bad.h',
    'sketch.ino',
    'build_opt.h/',
    'src/a.ino',
    'src/a.cpp\n',
  ]) {
    await assert.rejects(
      compile({ source: 'void setup(){}', files: [{ path, text: '' }] }),
      /Use |Duplicate|Missing|Create folders/,
    )
  }
})

test('compiles, runs and replays edited sketches', async (t) => {
  const { page, screenshot, finish } = await openApp(t, {
    width: 1380,
    height: 840,
    timeout: 5000,
  })
  await page.getByText('Button & serial example').click()
  const source = await page.inputValue('textarea')
  const build = async (text) => {
    await page.fill('textarea', text)
    await page.click('.compile')
    await page.waitForSelector('.diagnostic', { timeout: 19000 })
    return page.textContent('.diagnostic')
  }
  assert.match(await build('void setup() { invalid; } void loop(){}'), /error:/)
  assert.equal(await page.isDisabled('.run'), true)
  assert.match(
    await build(source.replace('Pressed', 'Pushed')),
    /Compiled for Uno/,
  )
  await page.click('.run')
  const trace = page.locator('.trace')
  await trace.getByText('Released', { exact: false }).waitFor()
  const lit = (id) => page.getAttribute('[data-part="' + id + '"]', 'data-lit')
  assert.equal(await lit('L1'), 'true')
  assert.equal(await lit('L2'), 'false')
  const sw = page.locator('[data-part=B1] .art')
  await sw.hover()
  await page.mouse.down()
  await trace.getByText('Pushed', { exact: false }).waitFor()
  assert.equal(await lit('L1'), 'false')
  assert.equal(await lit('L2'), 'true')
  await screenshot('button')
  await page.mouse.up()
  await page.waitForFunction(
    () =>
      document.querySelector('.trace').textContent.split('Released').length ===
      3,
  )
  const recorded = await trace.textContent()
  await page.click('.run')
  await page.click('[title="Step one instruction"]')
  await page.waitForSelector('.Paused')
  const before = await trace.locator('div').first().textContent()
  await page.click('[title="Step one instruction"]')
  await page.waitForFunction(
    (old) => document.querySelector('.trace div').textContent !== old,
    before,
  )
  await page.click('[title="Replay recorded inputs"]')
  await page.waitForFunction(
    (t) => document.querySelector('.trace').textContent === t,
    recorded,
  )
  await page.getByText('Pins', { exact: true }).click()
  await trace.getByText('D2 5.00 V', { exact: true }).waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'Serial', exact: true }).click()
  await page.click('[title="Replay recorded inputs"]')
  await page.waitForFunction(
    (t) => document.querySelector('.trace').textContent === t,
    recorded,
  )
  const action = async (title, path) => {
    await page.click('[title="' + title + '"]')
    await page.fill('[aria-label="Sketch path"]', path)
    await page.click('.path-form [type=submit]')
  }
  await action('New folder', 'sensors')
  await action('Rename or move', 'src/drivers')
  await action('New file', 'src/drivers/value.h')
  await page.fill('textarea', '#pragma once\nint reading();')
  await action('New file', 'src/drivers/value.cpp')
  await page.fill('textarea', '#include "value.h"\nint reading(){return 42;}')
  await page.click('.sketch-tree [title="sketch.ino"]')
  const multi =
    '#include "src/drivers/value.h"\nvoid setup(){Serial.begin(9600);Serial.println(reading());}\nvoid loop(){}'
  assert.match(await build(multi), /Compiled for Uno/)
  await page.reload()
  await page.getByRole('button', { name: 'Serial', exact: true }).click()
  await page.click('.run')
  await trace.getByText('42', { exact: false }).waitFor()
  await page.click('[title="src/drivers/value.h"]')
  assert.match(await page.inputValue('textarea'), /int reading/)
  await page.fill('textarea', 'void reading();')
  await page.click('.run')
  await page
    .locator('[role=alert]')
    .filter({ hasText: /Source changed/ })
    .waitFor()
  await page.click('[title="src/drivers/"]')
  page.once('dialog', (d) => d.accept())
  await page.click('[title="Delete file or folder"]')
  await page.waitForSelector('[title="src/drivers/value.cpp"]', {
    state: 'detached',
  })
  await page.click('[title="Undo"]')
  await page.waitForSelector('[title="src/drivers/value.cpp"]')
  await page.getByText('Multi-file blink example').click()
  await page.click('.compile')
  await page
    .locator('.diagnostic')
    .filter({ hasText: 'Compiled for Uno' })
    .waitFor({ timeout: 19000 })
  await page.click('.run')
  await page.waitForSelector('[data-part=L1][data-lit=true]')
  await page.waitForSelector('[data-part=L1][data-lit=false]')
  finish()
})
