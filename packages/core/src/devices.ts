import { sensor, sensors, type Module } from './modules.ts'
// Version 1 models. Sensor curves are nominal educational approximations.
export const controls = {
  ...sensors,
  joystick: { label: 'Stick', unit: '', min: 0, max: 10200, initial: 5100 },
  tilt: { label: 'Inclination', unit: '°', min: -90, max: 90, initial: 0 },
  reed: { label: 'Magnet', unit: '', min: 0, max: 1, initial: 0 },
  force: { label: 'Force', unit: 'N', min: 0, max: 100, initial: 0 },
  pot: { label: 'Wiper', unit: '%', min: 0, max: 100, initial: 50 },
  ldr: { label: 'Illuminance', unit: 'lx', min: 0, max: 1000, initial: 100 },
  ntc: { label: 'Temperature', unit: '°C', min: -20, max: 100, initial: 25 },
  slide: { label: 'Contact', unit: '', min: 0, max: 1, initial: 0 },
}
export type Adjustable = keyof typeof controls
export type Stimulus = { id: string; cycle: number } & (
  | { reply: string }
  | { down: boolean }
  | { value: number; pin?: string }
)
export function adjustable(kind: string): kind is Adjustable {
  return Object.hasOwn(controls, kind)
}
export function validValue(kind: string, value: unknown) {
  return (
    adjustable(kind) &&
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= controls[kind].min &&
    value <= controls[kind].max
  )
}
export function resistance(kind: 'ldr' | 'ntc', value: number) {
  return kind === 'ldr'
    ? Math.min(1e6, 10000 * (100 / Math.max(0.01, value)) ** 0.7)
    : 10000 * Math.exp(3950 * (1 / (value + 273.15) - 1 / 298.15))
}
/** Settings with two positions toggle on click instead of dragging. */
export function isToggle(kind: Adjustable) {
  return controls[kind].min === 0 && controls[kind].max === 1
}
export type Branch = {
  a: string
  b: string
  r: number
  /** Diode-like branches carry an ID and conduct above `drop` volts. */
  led?: string
  drop?: number
}
/** Operations a device model may use. Names are the device's own terminals. */
type Stamp = {
  value: number
  resistor(a: string, b: string, ohms: number): void
  /** Reported as `ID.a`, or as the device itself when `whole` is set. */
  diode(
    a: string,
    b: string,
    options: { r: number; drop: number; whole?: boolean },
  ): void
  join(a: string, b: string): void
}
type Model = (stamp: Stamp) => void

const moduleModel =
  (input?: string): Model =>
  ({ resistor }) => {
    resistor('VCC', 'GND', 1000)
    if (input) resistor(input, 'GND', 100000)
  }
const segments = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp']

/** One electrical model per device kind. The compiler rejects missing entries. */
const models: Record<Adjustable | Module | Actuator | Instrument, Model> = {
  temperature: moduleModel(),
  humidity: moduleModel(),
  soil: moduleModel(),
  rain: moduleModel(),
  water: moduleModel(),
  ambient: moduleModel(),
  pir: moduleModel(),
  ranger: moduleModel('TRIG'),
  lamp: moduleModel('IN'),
  buzzer: moduleModel('IN'),
  seven({ diode }) {
    for (const segment of segments) diode(segment, 'K', { r: 10, drop: 2 })
  },
  rgb({ diode }) {
    diode('R', 'K', { r: 10, drop: 2 })
    diode('G', 'K', { r: 10, drop: 2.2 })
    diode('B', 'K', { r: 10, drop: 3.1 })
  },
  diode: ({ diode }) => diode('A', 'K', { r: 1, drop: 0.7, whole: true }),
  relay: ({ resistor }) => resistor('A1', 'A2', 125),
  servo: ({ resistor }) => resistor('V+', 'GND', 500),
  motor: ({ resistor }) => resistor('+', '-', 50),
  ammeter: ({ resistor }) => resistor('+', '-', 0.1),
  // Ideal instruments observe the solution without loading the circuit.
  probe() {},
  meter() {},
  joystick({ value, resistor }) {
    for (const [axis, position] of [
      ['X', value % 101],
      ['Y', Math.floor(value / 101)],
    ] as const) {
      resistor('GND', axis, position * 100)
      resistor(axis, 'V+', (100 - position) * 100)
    }
  },
  tilt({ value, join }) {
    if (value >= 30) join('1', '2')
  },
  reed({ value, join }) {
    if (value === 1) join('1', '2')
  },
  force: ({ value, resistor }) => resistor('1', '2', 1e6 / (1 + value * 10)),
  pot({ value, resistor }) {
    resistor('1', 'W', 100 * value)
    resistor('W', '2', 100 * (100 - value))
  },
  slide: ({ value, join }) => join('C', value ? 'B' : 'A'),
  ldr: ({ value, resistor }) => resistor('1', '2', resistance('ldr', value)),
  ntc: ({ value, resistor }) => resistor('1', '2', resistance('ntc', value)),
}
type Actuator = 'servo' | 'motor' | 'relay' | 'seven' | 'rgb' | 'diode'
type Instrument = 'probe' | 'meter' | 'ammeter'
export type Device = {
  id: string
  kind: keyof typeof models
  value?: number
  echo?: boolean
}
export function isDevice(kind: string): kind is Device['kind'] {
  return Object.hasOwn(models, kind)
}
/** Adds every device's branches to `edges` and its closed contacts through `join`. */
export function stampDevices(
  devices: Device[],
  edges: Branch[],
  join: (a: string, b: string) => void,
) {
  for (const { kind, id, value } of devices) {
    if (adjustable(kind) && !sensor(kind) && !validValue(kind, value))
      throw Error('Invalid setting for ' + id)
    const pin = (name: string) => id + '.' + name
    models[kind]({
      value: value ?? 0,
      join: (a, b) => join(pin(a), pin(b)),
      resistor(a, b, r) {
        if (r === 0) join(pin(a), pin(b))
        else edges.push({ a: pin(a), b: pin(b), r })
      },
      diode(a, b, { r, drop, whole }) {
        edges.push({
          a: pin(a),
          b: pin(b),
          led: whole ? id : pin(a),
          r,
          drop,
        })
      },
    })
  }
}

export function validReply(reply: unknown) {
  return (
    typeof reply === 'string' &&
    /^(WIFI (CONNECTED|DISCONNECTED)|HTTP (ERROR|[1-5][0-9]{2})( [01])?)$/.test(
      reply,
    )
  )
}
