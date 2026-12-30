import { CLOCK_HZ } from './boards.ts'
import type { Voltages } from './circuit.ts'
import type { Device } from './devices.ts'
/** Advances servo and motor shafts from solved voltages on the virtual clock. */
export class Motion {
  private at = 0
  private volts: Voltages = {}
  private parts: {
    id: string
    kind: Device['kind']
    angle: number
    target: number
    rise: number | null
  }[]
  constructor(devices: Device[]) {
    this.parts = devices
      .filter((d) => d.kind === 'servo' || d.kind === 'motor')
      .map((d) => ({
        ...d,
        angle: d.kind === 'servo' ? 90 : 0,
        target: 90,
        rise: null,
      }))
  }
  advance(cycle: number, next = this.volts) {
    const seconds = (cycle - this.at) / CLOCK_HZ
    for (const part of this.parts) {
      const { id } = part
      const read = (map: Voltages, a: string, b: string) => {
        const hi = map[id + '.' + a],
          lo = map[id + '.' + b]
        return hi == null || lo == null ? 0 : hi - lo
      }
      if (part.kind === 'motor') {
        // Geared output, nominal 60 rpm at 5 V with no external load.
        part.angle =
          (part.angle + seconds * 72 * read(this.volts, '+', '-') + 360) % 360
        continue
      }
      const powered = read(this.volts, 'V+', 'GND') >= 4.5
      if (powered)
        part.angle += Math.max(
          -seconds * 500,
          Math.min(seconds * 500, part.target - part.angle),
        )
      if (read(next, 'V+', 'GND') < 4.5) {
        part.rise = null
        part.target = part.angle
        continue
      }
      const high = read(next, 'SIG', 'GND') >= 3
      if (high && part.rise === null) part.rise = cycle
      if (!high && part.rise !== null) {
        const us = (cycle - part.rise) / 16
        if (us >= 500 && us <= 2500)
          part.target = Math.min(180, Math.max(0, (us - 1000) * 0.18))
        part.rise = null
      }
    }
    this.volts = next
    this.at = cycle
  }
  sample() {
    return Object.fromEntries(this.parts.map((p) => [p.id, p.angle]))
  }
  get enabled() {
    return this.parts.length > 0
  }
}
