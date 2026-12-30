import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { EdgeMessage } from '@protoforge/simulator'
import { initialState, reduce } from '../../apps/web/src/simulation/state.ts'

const edge: EdgeMessage = {
  type: 'edge',
  cycle: 16_000_000,
  changes: [
    ['uno.D7', 5],
    ['uno.D2', 'pullup'],
  ],
  leds: { L: 27 },
  volts: { 'uno.D7': 5 },
  loads: {},
  meters: {},
  inputs: { 'uno.D2': 5 },
  mA: 27,
  on: true,
  overload: true,
  peakLED: 27.25,
  peakResistor: 0,
}
const running = reduce(initialState(), { type: 'started', replay: false })

test('projects an electrical change', () => {
  const s = reduce(running, edge)
  assert.deepEqual(s.pins, { 'uno.D7': 5, 'uno.D2': 5 })
  assert.equal(s.overload, 'LED peak 27.3 mA exceeds 20 mA')
  assert.deepEqual(s.log, ['1.000000 s   D7 5V  D2 pullup   27.00 mA'])
})
test('records live inputs but not replayed ones', () => {
  const event = { id: 'B1', down: true, cycle: 5 }
  const s = reduce(running, { ...edge, event })
  assert.deepEqual(s.events, [event])
  assert.deepEqual(s.pressed, ['B1'])
  const replay = reduce(s, { type: 'started', replay: true })
  assert.deepEqual(reduce(replay, { ...edge, event }).events, [event])
  assert.deepEqual(reduce(s, { type: 'started', replay: false }).events, [])
})
test('an error resets the run and keeps the recording', () => {
  const event = { id: 'P', value: 3, cycle: 5 }
  const s = reduce(reduce(running, { ...edge, event }), {
    type: 'error',
    message: 'Short',
  })
  assert.equal(s.status, 'Ready')
  assert.equal(s.error, 'Short')
  assert.deepEqual(s.events, [event])
  assert.deepEqual(s.values, {})
})
