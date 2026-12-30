import type { Board } from './boards.ts'
import type { Device } from './devices.ts'

/** Electrical description of a project. Contains no geometry. */
export type Circuit = {
  standalone?: boolean
  board?: Board
  parts: Record<string, 'led' | number>
  wires: [string, string][]
  terminals?: string[]
  buttons?: string[]
  devices?: Device[]
}
/** Terminal drives: volts, high impedance (null) or a pull-up to 5 V. */
export type Drives = Record<string, number | null | 'pullup'>
/** Solved terminal voltages. Null means floating. */
export type Voltages = Record<string, number | null>
export type Load = { mA: number; mW: number }
/** Results may be shared between calls. Treat them as immutable. */
export type Solution = {
  leds: Record<string, number>
  volts: Voltages
  loads: Record<string, Load>
  meters: Record<string, number | null>
  inputs: Voltages
  mA: number
  on: boolean
  overload: boolean
}
