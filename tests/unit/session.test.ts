import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Circuit } from '@protoforge/core'
import {
  createSession,
  type Command,
  type EdgeMessage,
  type Message,
} from '@protoforge/simulator'
import { selfLoop, toggleD7 } from '../support/avr-program.ts'

/** Runs until the session ends and returns everything it published. */
function run(command: Partial<Extract<Command, { circuit: Circuit }>>) {
  return new Promise<Message[]>((resolve) => {
    const messages: Message[] = []
    const send = createSession((message) => {
      messages.push(structuredClone(message))
      if (message.type === 'done' || message.type === 'error') resolve(messages)
    })
    send({ circuit: led, hex: toggleD7, batch: 1000, end: 4000, ...command })
  })
}
const led: Circuit = {
  parts: { R: 330, L: 'led' },
  wires: [
    ['uno.D7', 'R.1'],
    ['R.2', 'L.A'],
    ['L.K', 'uno.GND'],
  ],
}
const edges = (messages: Message[]) =>
  messages.filter((m): m is EdgeMessage => m.type === 'edge')

test('drives an LED from machine code, independent of batch size', async () => {
  const long = edges(await run({}))
  assert.ok(long.length > 900)
  assert.ok(long.some((e) => Math.abs(e.mA - 3000 / 340) < 1e-9))
  assert.ok(long.some((e) => e.mA === 0))
  assert.deepEqual(edges(await run({ batch: 77 })), long)
})
test('publishes mean current when paced', async () => {
  const circuit = led
  // Stay below the display limit of 128 transitions per batch.
  const messages = edges(
    await run({ circuit, paced: true, batch: 400, end: 1200 }),
  )
  const mean = messages.at(-1)!.average!.L
  assert.ok(Math.abs(mean - 1500 / 340) < 0.2, String(mean))
})
test('applies scheduled inputs at their recorded cycle', async () => {
  const circuit: Circuit = {
    parts: {},
    terminals: ['B.1', 'B.2', 'B.3', 'B.4'],
    buttons: ['B'],
    wires: [
      ['B.1', 'uno.5V'],
      ['B.3', 'uno.D2'],
    ],
  }
  const schedule = [
    { id: 'B', down: true, cycle: 500 },
    { id: 'B', down: false, cycle: 2500 },
  ]
  const inputs = edges(await run({ circuit, hex: selfLoop, schedule })).filter(
    (e) => e.event,
  )
  assert.deepEqual(
    inputs.map((e) => [e.cycle, e.inputs['uno.D2']]),
    [
      [500, 5],
      [2500, null],
    ],
  )
})
test('drives ESP pins manually without firmware', async () => {
  const circuit: Circuit = { ...led, board: 'esp32' }
  circuit.wires = [['uno.IO4', 'R.1'], ...led.wires.slice(1)]
  const schedule = [{ id: 'uno', pin: 'IO4', value: 1, cycle: 10 }]
  const last = edges(await run({ circuit, hex: '', schedule })).at(-1)!
  assert.equal(last.volts['uno.IO4'], 3.3)
  assert.ok(Math.abs(last.mA - 1300 / 340) < 1e-9)
  // GPIO 34 is input only.
  const invalid = [{ id: 'uno', pin: 'IO34', value: 1, cycle: 10 }]
  const failed = await run({ circuit, hex: '', schedule: invalid })
  assert.deepEqual(failed.at(-1), {
    type: 'error',
    message: 'Error: Invalid GPIO drive',
  })
})
test('reports invalid commands as errors', async () => {
  for (const [command, message] of [
    [{ hex: 'garbage' }, /HEX record/],
    [{ batch: 0 }, /Invalid budget/],
    [
      {
        schedule: [
          { id: 'B', down: true, cycle: 9 },
          { id: 'B', down: true, cycle: 3 },
        ],
      },
      /stimulus order/,
    ],
  ] as const) {
    const last = (
      await run({
        ...command,
        schedule: 'schedule' in command ? [...command.schedule] : [],
      })
    ).at(-1)!
    assert.ok(last.type === 'error')
    assert.match(last.message, message)
  }
})
