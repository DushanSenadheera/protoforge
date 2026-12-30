import { performance } from 'node:perf_hooks'
import { createSolver, solve, type Drives } from '@protoforge/core'
import { circuit, make, pwmExample } from '@protoforge/workspace'

/** Compares one-shot solving with a reused solver on PWM-like pin changes. */
const project = pwmExample('', '')
project.parts.push(make('breadboard', 'BB', { x: 0, y: 0 }))
const netlist = circuit(project)
const pins = Object.fromEntries(
  Array.from({ length: 14 }, (_, i) => ['uno.D' + i, 0]),
)
const states: Drives[] = [0, 5].flatMap((r) =>
  [0, 5].map((g) => ({
    'uno.GND': 0,
    'uno.5V': 5,
    ...pins,
    'uno.D11': r,
    'uno.D10': g,
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => ['uno.A' + i, null])),
  })),
)
function measure(name: string, run: (drives: Drives) => unknown) {
  const deadline = performance.now() + 1000
  let count = 0
  const start = performance.now()
  while (performance.now() < deadline) run(states[count++ % states.length])
  const each = ((performance.now() - start) * 1000) / count
  console.log(`${name.padEnd(16)} ${each.toFixed(1)} µs per change`)
}
const reused = createSolver(netlist)
measure('one-shot', (drives) => solve(netlist, drives))
measure('reused solver', (drives) => reused(drives))
