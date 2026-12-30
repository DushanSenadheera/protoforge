import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isBoard, solve, type Stimulus } from '@protoforge/core'
import {
  analogExample,
  categories,
  circuit,
  example,
  gpioExample,
  kinds,
  library,
  make,
  modularBlink,
  pwmExample,
  relayExample,
  servoExample,
  starterProject,
  starters,
  switchExample,
  validate,
  type Project,
} from '@protoforge/workspace'
import { rails } from '../support/circuits.ts'

test('every bundled project is valid', () => {
  for (const create of [
    example,
    switchExample,
    analogExample,
    pwmExample,
    servoExample,
  ])
    validate(create('', ''))
  for (const create of [relayExample, modularBlink, gpioExample])
    validate(create())
  for (const s of starters) validate(starterProject(s, { hex: '', sketch: '' }))
})
test('every catalog entry can be found, placed and solved', () => {
  for (const kind of kinds) {
    const { name, pins, categories: listed } = library[kind]
    assert.ok(name && listed.length, kind)
    assert.ok(listed.every((c) => categories.includes(c)))
    assert.equal(new Set(pins.map((p) => p.name)).size, pins.length, kind)
    if (isBoard(kind)) continue
    const project: Project = {
      ...example('', ''),
      parts: [
        make('uno', 'uno', { x: 0, y: 0 }),
        make(kind, 'X', { x: 0, y: 0 }),
      ],
      wires: [],
    }
    const state = solve(circuit(validate(project)), rails)
    for (const pin of pins) assert.ok('X.' + pin.name in state.volts, kind)
  }
})
test('geometry has no electrical effect', () => {
  const project = example('', '')
  const moved = structuredClone(project)
  for (const part of moved.parts) Object.assign(part, { x: 0, y: 0, r: 3 })
  moved.wires.forEach((w) => (w.bends = []))
  assert.deepEqual(circuit(moved), circuit(project))
})
test('rejects untrusted project data', () => {
  const broken = (edit: (p: Project) => void) => {
    const p = example('', '')
    edit(p)
    return () => validate(p)
  }
  assert.throws(
    broken((p) => (p.version = 9 as 1)),
    /unsupported version/,
  )
  assert.throws(
    broken((p) => (p.files = [])),
    /unsupported version/,
  )
  assert.throws(
    broken((p) => (p.parts[1].id = 'uno')),
    /component/,
  )
  assert.throws(
    broken((p) => (p.parts[1].id = '__proto__')),
    /component/,
  )
  assert.throws(
    broken((p) => (p.parts[1].x = NaN)),
    /component/,
  )
  assert.throws(
    broken((p) => (p.wires[0].a = 'uno.D99')),
    /wiring/,
  )
  assert.throws(
    broken((p) => (p.wires[0].color = 'url(x)')),
    /wiring/,
  )
  assert.throws(
    broken((p) => (p.hex = 'garbage')),
    /HEX/,
  )
  const events = (...e: Stimulus[]) => broken((p) => (p.events = e))
  assert.throws(events({ id: 'L1', down: true, cycle: 1 }), /recording/)
  assert.throws(
    events({ id: 'uno', pin: 'IO4', value: 1, cycle: 1 }),
    /recording/,
  )
  assert.throws(events({ id: 'uno', reply: 'rm -rf', cycle: 1 }), /recording/)
  events({ id: 'uno', reply: 'HTTP 204', cycle: 1 })()
})
