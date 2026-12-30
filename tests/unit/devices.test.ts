import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Motion, Ranger, type Drives } from '@protoforge/core'
import { near, rails, solveDevice } from '../support/circuits.ts'

test('resistive sensors change a divider', () => {
  for (const [kind, nominal] of [
    ['ldr', 100],
    ['ntc', 25],
  ] as const) {
    const read = (value: number) =>
      solveDevice(
        kind,
        '1 2',
        [
          ['X.1', 'uno.5V'],
          ['X.2', 'uno.A0'],
          ['X.2', 'R.1'],
          ['R.2', 'uno.GND'],
        ],
        { value, parts: { R: 10000 } },
      ).inputs['uno.A0']
    near(read(nominal), 2.5)
    assert.ok(read(nominal * 2)! > 2.5)
  }
})
test('slide switch selects a side', () => {
  for (const value of [0, 1])
    near(
      solveDevice(
        'slide',
        'A B C',
        [
          ['uno.GND', 'X.A'],
          ['uno.5V', 'X.B'],
          ['X.C', 'uno.A0'],
        ],
        { value },
      ).inputs['uno.A0'],
      5 * value,
    )
})
test('diode conducts one way and is not an LED', () => {
  for (const forward of [true, false]) {
    const [a, k] = forward ? ['X.A', 'X.K'] : ['X.K', 'X.A']
    const d = solveDevice(
      'diode',
      'A K',
      [
        ['uno.5V', 'R.1'],
        ['R.2', 'uno.A0'],
        ['R.2', a],
        [k, 'uno.GND'],
      ],
      { parts: { R: 1000 } },
    )
    near(d.inputs['uno.A0'], forward ? 0.7 + 4.3 / 1001 : 5)
    near(d.mA, 0)
  }
})
test('RGB and seven-segment channels light separately', () => {
  const rgb = solveDevice(
    'rgb',
    'R K G B',
    [
      ['uno.GND', 'X.K'],
      ['uno.5V', 'R.1'],
      ['R.2', 'X.R'],
      ['uno.5V', 'B.1'],
      ['B.2', 'X.B'],
    ],
    { parts: { R: 330, B: 330 } },
  )
  near(rgb.leds['X.R'], 3000 / 340)
  near(rgb.leds['X.G'], 0)
  near(rgb.leds['X.B'], 1900 / 340)
  const digit = solveDevice(
    'seven',
    'a b c d e f g dp K',
    [
      ['X.K', 'uno.GND'],
      ['X.a', 'R.1'],
      ['R.2', 'uno.5V'],
    ],
    { parts: { R: 330 } },
  )
  assert.ok(digit.leds['X.a'] > 8 && digit.leds['X.b'] === 0)
})
test('instruments read without inventing levels', () => {
  assert.equal(solveDevice('meter', '+ -', []).meters.X, null)
  assert.equal(solveDevice('probe', 'IN', []).meters.X, null)
  assert.equal(solveDevice('probe', 'IN', [['X.IN', 'uno.5V']]).meters.X, 5)
})
const drives: Drives = { ...rails, 'uno.D2': 'pullup' }
test('contact and force sensors pull an input down', () => {
  const read = (kind: 'tilt' | 'reed' | 'force', value: number) =>
    solveDevice(
      kind,
      '1 2',
      [
        ['X.1', 'uno.D2'],
        ['X.2', 'uno.GND'],
      ],
      { value, drives },
    ).inputs['uno.D2']!
  assert.equal(read('tilt', 29), 5)
  assert.equal(read('tilt', 30), 0)
  assert.equal(read('reed', 0), 5)
  assert.equal(read('reed', 1), 0)
  assert.ok(read('force', 100) < read('force', 1))
  assert.throws(() => read('tilt', 91), /Invalid setting for X/)
})
test('joystick reports both axes and its switch', () => {
  const stick = solveDevice(
    'joystick',
    'GND V+ X Y SW',
    [
      ['X.GND', 'uno.GND'],
      ['X.V+', 'uno.5V'],
      ['X.SW', 'uno.D2'],
    ],
    { value: 10100, drives, pressed: new Set(['X']) },
  )
  assert.equal(stick.volts['X.X'], 0)
  assert.equal(stick.volts['X.Y'], 5)
  assert.equal(stick.inputs['uno.D2'], 0)
})
test('modules need both supply wires', () => {
  const wires: [string, string][] = [
    ['X.GND', 'uno.GND'],
    ['X.VCC', 'uno.5V'],
  ]
  const read = (w: typeof wires) =>
    solveDevice('soil', 'GND VCC OUT', w, { value: 70, drives: rails }).volts[
      'X.OUT'
    ]
  assert.equal(read(wires), 3.5)
  for (const wire of wires) assert.equal(read([wire]), null)
})
test('motor turns with voltage and time', () => {
  const motion = new Motion([{ kind: 'motor', id: 'M' }])
  motion.advance(0, { 'M.+': 0, 'M.-': 5 })
  motion.advance(4_000_000)
  assert.equal(motion.sample().M, 270)
})
test('ranger answers valid triggers only', () => {
  const r = new Ranger()
  const high = { 'S.VCC': 5, 'S.GND': 0, 'S.TRIG': 5 }
  const low = { ...high, 'S.TRIG': 0 }
  r.sample(0, high, 'S', 20)
  r.sample(159, low, 'S', 20)
  assert.equal(r.next, Infinity)
  r.sample(200, high, 'S', 20)
  r.sample(360, low, 'S', 20)
  r.advance(3560)
  assert.equal(r.high, true)
  assert.equal(r.next, 3560 + 20 * 58 * 16)
  r.advance(r.next)
  assert.equal(r.high, false)
})
