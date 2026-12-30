import type { Voltages } from './circuit.ts'
// Nominal, powered modules. All signal levels are referenced to the module ground.
export const sensors = {
  temperature: {
    label: 'Temperature',
    unit: '°C',
    min: -20,
    max: 100,
    initial: 23,
  },
  humidity: { label: 'Humidity', unit: '% RH', min: 0, max: 100, initial: 55 },
  soil: { label: 'Soil moisture', unit: '%', min: 0, max: 100, initial: 35 },
  rain: { label: 'Wet surface', unit: '%', min: 0, max: 100, initial: 0 },
  water: { label: 'Water level', unit: '%', min: 0, max: 100, initial: 60 },
  ambient: { label: 'Light level', unit: '%', min: 0, max: 100, initial: 70 },
  pir: { label: 'Motion', unit: '', min: 0, max: 1, initial: 0 },
  ranger: { label: 'Distance', unit: 'cm', min: 2, max: 400, initial: 80 },
}
export type Sensor = keyof typeof sensors
export function sensor(kind: string): kind is Sensor {
  return Object.hasOwn(sensors, kind)
}
export type Module = Sensor | 'buzzer' | 'lamp'
export function isModule(kind: string): kind is Module {
  return sensor(kind) || kind === 'buzzer' || kind === 'lamp'
}
export function powered(v: Voltages, id: string) {
  const g = v[id + '.GND'],
    p = v[id + '.VCC']
  return p != null && g != null && p - g >= 4.5
}
export function enabled(v: Voltages, id: string) {
  return powered(v, id) && (v[id + '.IN'] ?? 0) - v[id + '.GND']! >= 3
}
export function output(kind: Sensor, value: number, echo: boolean) {
  if (kind === 'temperature') return 0.5 + value * 0.01
  if (kind === 'pir') return value ? 3.3 : 0
  if (kind === 'ranger') return echo ? 5 : 0
  return value * 0.05
}

// Echo timing is in 16 MHz cycles. Latch range on a valid trigger's falling edge.
export class Ranger {
  rise: number | null = null
  start = Infinity
  end = Infinity
  high = false
  get next() {
    return this.high ? this.end : this.start
  }
  sample(now: number, volts: Voltages, id: string, cm: number) {
    if (!powered(volts, id)) {
      this.rise = null
      this.start = this.end = Infinity
      this.high = false
      return
    }
    const trigger = (volts[id + '.TRIG'] ?? 0) - volts[id + '.GND']! >= 3
    if (trigger && this.rise === null) this.rise = now
    if (!trigger && this.rise !== null) {
      if (now - this.rise >= 160 && this.next === Infinity) {
        this.start = now + 200 * 16
        this.end = this.start + cm * 58 * 16
      }
      this.rise = null
    }
  }
  advance(now: number) {
    if (now >= this.end) {
      this.high = false
      this.start = this.end = Infinity
    } else if (now >= this.start) this.high = true
  }
}
