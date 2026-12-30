import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createSolver,
  solve,
  type Circuit,
  type Device,
  type Drives,
} from '@protoforge/core'
import { near, rails } from '../support/circuits.ts'

const drives: Drives = { ...rails, 'uno.D2': null }
const divider: Circuit = {
  parts: { a: 1000, b: 2000 },
  wires: [
    ['uno.5V', 'a.1'],
    ['a.2', 'b.1'],
    ['uno.D2', 'b.1'],
    ['b.2', 'uno.GND'],
  ],
}
test('divides voltage and reports floating inputs', () => {
  near(solve(divider, drives).inputs['uno.D2'], 10 / 3)
  const floating = { 'uno.5V': null, 'uno.GND': null, 'uno.D2': null }
  assert.equal(solve(divider, floating).inputs['uno.D2'], null)
  const isolated: Circuit = {
    parts: { L: 'led' },
    wires: [
      ['uno.D2', 'L.A'],
      ['L.K', 'uno.GND'],
    ],
  }
  assert.equal(solve(isolated, drives).inputs['uno.D2'], null)
})
test('solves parallel, shared and series LEDs in any wire order', () => {
  const parallel: Circuit = {
    parts: { a: 330, b: 1000, L: 'led', M: 'led' },
    wires: [
      ['uno.5V', 'a.1'],
      ['a.2', 'L.A'],
      ['L.K', 'uno.GND'],
      ['uno.5V', 'b.1'],
      ['b.2', 'M.A'],
      ['M.K', 'uno.GND'],
    ],
  }
  const values = solve(parallel, drives)
  near(values.leds.L, 3000 / 340)
  near(values.leds.M, 3000 / 1010)
  near(values.mA, values.leds.L + values.leds.M)
  const reversed = { ...parallel, wires: [...parallel.wires].reverse() }
  assert.deepEqual(solve(reversed, drives), values)

  const shared: Circuit = {
    parts: { a: 330, L: 'led', M: 'led' },
    wires: [
      ['uno.5V', 'a.1'],
      ['a.2', 'L.A'],
      ['a.2', 'M.A'],
      ['L.K', 'uno.GND'],
      ['M.K', 'uno.GND'],
    ],
  }
  near(solve(shared, drives).leds.M, 3000 / 670)
  const series: Circuit = {
    parts: { a: 330, L: 'led', M: 'led' },
    wires: [
      ['uno.5V', 'a.1'],
      ['a.2', 'L.A'],
      ['L.K', 'M.A'],
      ['M.K', 'uno.GND'],
    ],
  }
  near(solve(series, drives).leds.M, 1000 / 350)
})
const contacts: Circuit = {
  parts: {},
  terminals: ['S.1', 'S.2', 'S.3', 'S.4'],
  wires: [
    ['S.1', 'S.2'],
    ['S.3', 'S.4'],
    ['S.2', 'uno.D2'],
    ['S.4', 'uno.GND'],
  ],
}
test('joins button contacts and rejects shorts', () => {
  const pins: Drives = { ...rails, 'uno.D2': 'pullup' }
  const held = new Set(['S'])
  near(solve(contacts, pins).inputs['uno.D2'], 5)
  near(solve(contacts, pins, held).inputs['uno.D2'], 0)
  assert.throws(() => solve(contacts, { ...pins, 'uno.D2': 5 }, held), /Short/)
})
test('rejects invalid parts and unknown pins', () => {
  assert.throws(() => solve({ parts: { a: 0 }, wires: [] }, rails), /Invalid/)
  assert.throws(() => solve({ parts: { uno: 5 }, wires: [] }, rails), /Invalid/)
  const wires: Circuit['wires'] = [['x.1', 'uno.5V']]
  assert.throws(() => solve({ parts: {}, wires }, rails), /Unknown pin x\.1/)
})
test('a reused solver matches a fresh one after every change', () => {
  const dial: Device = { id: 'P', kind: 'pot', value: 20 }
  const sonar: Device = { id: 'U', kind: 'ranger', value: 50, echo: false }
  const circuit: Circuit = {
    ...contacts,
    devices: [dial, sonar],
    terminals: [
      ...contacts.terminals!,
      ...['P.1', 'P.W', 'P.2', 'U.VCC', 'U.TRIG', 'U.ECHO', 'U.GND'],
    ],
    wires: [
      ...contacts.wires,
      ['P.1', 'uno.GND'],
      ['P.2', 'uno.5V'],
      ['P.W', 'uno.A0'],
      ['U.VCC', 'uno.5V'],
      ['U.GND', 'uno.GND'],
    ],
  }
  const reused = createSolver(circuit)
  const pressed = new Set<string>()
  const check = (d2: Drives[string]) => {
    const pins: Drives = { ...rails, 'uno.D2': d2, 'uno.A0': null }
    assert.deepEqual(reused(pins, pressed), solve(circuit, pins, pressed))
    return reused(pins, pressed)
  }
  near(check('pullup').inputs['uno.A0'], 1)
  dial.value = 80
  near(check('pullup').inputs['uno.A0'], 4)
  assert.equal(check('pullup').volts['U.ECHO'], 0)
  sonar.echo = true
  assert.equal(check('pullup').volts['U.ECHO'], 5)
  pressed.add('S')
  near(check('pullup').inputs['uno.D2'], 0)
  pressed.delete('S')
  near(check('pullup').inputs['uno.D2'], 5)
  near(check(0).volts['S.1'], 0)
})
