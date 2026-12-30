import type { Drives, Voltages } from '@protoforge/core'

export type SerialByte = { cycle: number; byte: number }

/**
 * What a run needs from a controller. Implement this to add an emulator.
 * All times are virtual cycles. Implementations must not read wall time.
 */
export interface Machine {
  readonly cycles: number
  /** Program counter in words. Zero without a CPU. */
  readonly pc: number
  read(): Drives
  /** Runs until `limit` or the next pin change. Returns new drives on a change. */
  advance(limit: number): Drives | null
  /** Applies solved voltages to inputs. */
  feedback(inputs: Voltages): void
  /** Takes serial bytes transmitted since the previous call. */
  drain(): SerialByte[]
  /** Queues serial input. Absent without a serial port. */
  receive?(text: string): void
  /** Sets a manual GPIO level. Absent when firmware owns the pins. */
  drive?(pin: string, value: number): void
}
