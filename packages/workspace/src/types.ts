import type { Board, Device, Entry, Stimulus } from '@protoforge/core'

export type XY = { x: number; y: number }
export type Kind =
  | Board
  | Device['kind']
  | 'led'
  | 'resistor'
  | 'button'
  | 'breadboard'
  | 'supply'
  | 'ground'
export type Part = XY & {
  id: string
  kind: Kind
  value?: number
  /** Quarter turns clockwise. */
  r: number
  ohms: number
}
export type Wire = {
  id: string
  /** Terminal references of the form `partId.pin`. */
  a: string
  b: string
  bends: XY[]
  color?: string
}
/** Saved file format. Version 2 adds `files`. See docs/architecture.md. */
export type Project = {
  version: 1 | 2
  name: string
  parts: Part[]
  wires: Wire[]
  source: string
  files?: Entry[]
  hex: string
  /** Source revision that produced `hex`. */
  built: string
  events?: Stimulus[]
}
export type Pin = XY & { name: string }
