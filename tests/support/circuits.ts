import assert from 'node:assert/strict'
import { solve, type Device, type Drives } from '@protoforge/core'

export const rails = { 'uno.5V': 5, 'uno.GND': 0 }
export function near(actual: number | null, expected: number) {
  assert.ok(
    actual !== null && Math.abs(actual - expected) < 1e-6,
    `${actual} expected ${expected}`,
  )
}
/** Solves a single device `X` wired to the given drives. */
export function solveDevice(
  kind: Device['kind'],
  pins: string,
  wires: [string, string][],
  {
    value,
    parts = {},
    drives = { ...rails, 'uno.A0': null },
    pressed,
  }: {
    value?: number
    parts?: Record<string, number>
    drives?: Drives
    pressed?: Set<string>
  } = {},
) {
  const terminals = pins.split(' ').map((p) => 'X.' + p)
  const devices = [{ id: 'X', kind, value }]
  return solve({ devices, terminals, parts, wires }, drives, pressed)
}
