import type { Kind } from '@protoforge/workspace'

/** Everything artwork may react to. All values come from the simulation. */
export type ArtProps = {
  kind: Kind
  /** Powered module with its input driven high. */
  active?: boolean
  /** Mean LED current in mA. */
  current?: number
  power?: boolean
  /** Level of the onboard LED. */
  d13?: boolean
  held?: boolean
  ohms?: number
  /** Position or environment setting. */
  value?: number
  /** Instrument reading. */
  volts?: number | null
  rgb?: number[]
  angle?: number
  segments?: number[]
}
