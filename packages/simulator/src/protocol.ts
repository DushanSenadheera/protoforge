import type { Circuit, Drives, Solution, Stimulus } from '@protoforge/core'
import type { SerialByte } from './machine.ts'

export type RunCommand = {
  type?: 'run'
  circuit: Circuit
  hex: string
  /** Cycles per batch. Controls responsiveness, never results. */
  batch: number
  /** Cycle at which the run finishes. */
  end: number
  /** Follow wall time and publish one averaged sample per batch. */
  paced?: boolean
  /** Recorded inputs in cycle order. */
  schedule?: Stimulus[]
}
export type InputCommand =
  | { type: 'reply'; id: string; reply: string }
  | { type: 'button'; id: string; down: boolean }
  | { type: 'adjust'; id: string; value: number; pin?: string }
export type Command = 'pause' | 'resume' | 'step' | InputCommand | RunCommand

export type PinChange = [string, Drives[string]]
export type Transition = { cycle: number; mA: number; changes: PinChange[] }
export type EdgeMessage = Solution & {
  type: 'edge'
  cycle: number
  changes: PinChange[]
  drives?: Drives
  event?: Stimulus
  transitions?: Transition[]
  /** Mean LED currents over the batch. */
  average?: Record<string, number>
  peakLED: number
  peakResistor: number
}
export type Message =
  | EdgeMessage
  | { type: 'reply'; cycle: number; event: Stimulus }
  | { type: 'steady'; cycle: number; average: Record<string, number> }
  | { type: 'motion'; cycle: number; angles: Record<string, number> }
  | { type: 'serial'; cycle: number; bytes: SerialByte[] }
  | { type: 'clock'; cycle: number }
  | { type: 'paused'; cycle: number; pc: number }
  | { type: 'done'; cycle: number }
  | { type: 'error'; message: string }
