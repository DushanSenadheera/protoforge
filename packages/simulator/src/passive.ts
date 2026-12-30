import {
  CONTROLLER,
  espBoards,
  isESP,
  type Board,
  type Drives,
} from '@protoforge/core'
import type { Machine } from './machine.ts'

const HIGH_VOLTS = 3.3

/**
 * Powered circuit without a CPU. Only the stimulus clock advances. ESP boards
 * add manually driven GPIO. No firmware is involved.
 */
export function createPassive(board?: Board): Machine {
  const pin = (name: string) => CONTROLLER + '.' + name
  const drives: Drives = { [pin('GND')]: 0, [pin('5V')]: 5 }
  const manual = board && isESP(board) ? espBoards[board] : undefined
  if (manual) {
    drives[pin('3V3')] = HIGH_VOLTS
    for (const name of manual.analogInputs ?? []) drives[pin(name)] = null
    for (const n of manual.rows.flat()) drives[pin('IO' + n)] = null
  }
  let cycle = 0
  return {
    get cycles() {
      return cycle
    },
    pc: 0,
    read: () => ({ ...drives }),
    advance(limit) {
      cycle = limit
      return null
    },
    feedback() {},
    drain: () => [],
    ...(manual && {
      drive(name: string, value: number) {
        drives[pin(name)] = value === -1 ? null : value * HIGH_VOLTS
      },
    }),
  }
}
