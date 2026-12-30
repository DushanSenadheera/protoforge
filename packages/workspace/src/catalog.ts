import { avrBoards, espBoards, isBoard, type ESP } from '@protoforge/core'
import type { Kind, Pin } from './types.ts'

export const categories = [
  'Beginner IoT',
  'Inputs',
  'Outputs',
  'Power & wiring',
  'Boards & tools',
  'Passives',
] as const
export type Category = (typeof categories)[number]

/** Editor metadata for a part. Electrical behavior lives in @protoforge/core. */
export type PartDefinition = {
  name: string
  w: number
  h: number
  /** Terminal positions relative to the center of the unrotated part. */
  pins: Pin[]
  categories: readonly Category[]
  /** Extra search terms. */
  keywords?: string
  /** Explanation shown in the Inspector. */
  help?: string
  /** Placement of the canvas caption. Defaults to centered below the part. */
  label?: { x?: number; above?: boolean; hidden?: boolean }
}
type Shape = Pick<PartDefinition, 'name' | 'w' | 'h' | 'pins'>

const pin = (name: string, x: number, y: number) => ({ name, x, y })
const list = <T>(n: number, f: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => f(i))
function modulePins(name: string, signal = 'OUT'): Shape {
  return {
    name,
    w: 126,
    h: 134,
    pins: [pin('VCC', -40, 61), pin(signal, 0, 61), pin('GND', 40, 61)],
  }
}
function unoProfile(name: string): Shape {
  return {
    name,
    w: 300,
    h: 212,
    pins: [
      ...list(14, (i) => pin('D' + i, 131 - i * 16 - (i >= 8 ? 6 : 0), -87)),
      pin('GND', -15, 87),
      pin('5V', -47, 87),
      ...list(6, (i) => pin('A' + i, 51 + i * 16, 87)),
    ],
  }
}
function compact(name: string, rows: string[][]): Shape {
  const w = Math.max(214, Math.max(...rows.map((r) => r.length)) * 20 + 28)
  return {
    name,
    w,
    h: 144,
    pins: rows.flatMap((row, i) =>
      row.map((n, j) => pin(n, (j - (row.length - 1) / 2) * 20, i ? 60 : -60)),
    ),
  }
}
function espProfile(k: ESP): Shape {
  const { name, rows, analogInputs = [] } = espBoards[k]
  const [a, b] = rows.map((row) => row.map((n) => 'IO' + n))
  return compact(name, [
    ['3V3', ...a, 'GND', '5V'],
    [...analogInputs, ...b],
  ])
}
/** Every placeable part. The compiler rejects kinds without an entry. */
export const library: Record<Kind, PartDefinition> = {
  temperature: {
    ...modulePins('Room temp'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'temp thermometer analog',
    help: 'OUT rises 10 mV per °C from 0.5 V at 0 °C. Try (analogRead(A0) * 5.0 / 1024 - 0.5) * 100.',
  },
  humidity: {
    ...modulePins('Air humidity'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'humidity analog sensor',
    help: 'Relative humidity. 0–100% RH maps to 0–5 V on OUT.',
  },
  soil: {
    ...modulePins('Soil moisture'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'garden plant moisture',
    help: 'Drag the probe to vary soil moisture. Dry soil gives 0 V and wet soil gives 5 V.',
  },
  rain: {
    ...modulePins('Rain sensor'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'weather wet',
    help: 'Simulate drops covering the sensor. OUT is 0 V when dry and 5 V at full coverage.',
  },
  water: {
    ...modulePins('Water level'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'tank flood sensor',
    help: 'Drag vertically to fill the tank. OUT rises from 0 V when empty to 5 V when full.',
  },
  ambient: {
    ...modulePins('Light sensor'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'photo auto lighting',
    help: 'The divider is included. OUT increases from 0 V in darkness to 5 V at maximum brightness.',
  },
  pir: {
    ...modulePins('PIR motion'),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'infrared security movement',
    help: 'Click the dome to toggle motion. OUT is 3.3 V with motion and 0 V when still. Use digitalRead().',
  },
  lamp: {
    ...modulePins('Lamp module', 'IN'),
    categories: ['Beginner IoT', 'Outputs'],
    label: { above: true },
    keywords: 'lamp bulb',
    help: 'Drive IN high to turn the lamp on. Its simulated driver and current limiter are built in.',
  },
  buzzer: {
    ...modulePins('Active buzzer', 'IN'),
    categories: ['Beginner IoT', 'Outputs'],
    label: { above: true },
    keywords: 'alarm sound',
    help: 'Drive IN high to sound the alarm. Enable sound below to hear it. The visual indicator works while muted.',
  },
  ranger: {
    name: 'Ultrasonic',
    w: 176,
    h: 134,
    pins: ['VCC', 'TRIG', 'ECHO', 'GND'].map((name, i) =>
      pin(name, i * 40 - 60, 61),
    ),
    categories: ['Beginner IoT', 'Inputs'],
    label: { above: true },
    keywords: 'distance HC-SR04 sonar',
    help: 'Drive TRIG high for at least 10 µs. Divide the ECHO pulse width in microseconds by 58 to get cm. Drag to change distance.',
  },
  uno: {
    ...unoProfile(avrBoards.uno.name),
    categories: ['Boards & tools'],
    label: { x: 100 },
  },
  unomini: {
    ...unoProfile(avrBoards.unomini.name),
    categories: ['Boards & tools'],
  },
  unowifi: {
    ...unoProfile(avrBoards.unowifi.name),
    categories: ['Boards & tools'],
    keywords: 'uno wifi developer edition',
    help: 'Original developer edition. AVR only. The Wi-Fi tab provides the virtual serial gateway.',
  },
  nano: {
    ...compact(avrBoards.nano.name, [
      ['D13', ...list(8, (i) => 'A' + i), '5V', 'GND'],
      list(13, (i) => 'D' + (12 - i)),
    ]),
    categories: ['Boards & tools'],
    keywords: 'classic avr',
    help: 'A6 and A7 are analog inputs only.',
  },
  esp8266: {
    ...espProfile('esp8266'),
    categories: ['Boards & tools'],
    keywords: 'wemos lolin d1 mini',
  },
  esp32: {
    ...espProfile('esp32'),
    categories: ['Boards & tools'],
    keywords: 'espressif esp-32 wroom',
  },
  esp32c3: {
    ...espProfile('esp32c3'),
    categories: ['Boards & tools'],
    keywords: 'esp c3 riscv',
  },
  led: {
    name: 'Red LED',
    w: 76,
    h: 116,
    pins: [pin('A', -16, 51), pin('K', 16, 51)],
    categories: ['Outputs'],
    label: { x: -19 },
  },
  resistor: {
    name: 'Resistor',
    w: 148,
    h: 44,
    pins: [pin('1', -70, 0), pin('2', 70, 0)],
    categories: ['Passives'],
  },
  button: {
    name: 'Push button',
    w: 100,
    h: 86,
    pins: [
      pin('1', -44, -24),
      pin('2', -44, 24),
      pin('3', 44, -24),
      pin('4', 44, 24),
    ],
    categories: ['Inputs'],
    help: 'Hold the button on the running canvas to join pairs 1–2 and 3–4.',
  },
  pot: {
    name: 'Potentiometer',
    w: 106,
    h: 112,
    pins: [pin('1', -34, 50), pin('W', 0, 50), pin('2', 34, 50)],
    categories: ['Inputs'],
    label: { x: 84 },
    keywords: 'variable resistor dial knob',
    help: '10 kΩ linear. Connect 1 to GND, 2 to 5 V and W to an analog pin.',
  },
  ldr: {
    name: 'Photoresistor',
    w: 84,
    h: 112,
    pins: [pin('1', -19, 50), pin('2', 19, 50)],
    categories: ['Inputs'],
    keywords: 'light sensor photocell',
    help: 'LDR light sensor. Use in a voltage divider with a fixed resistor. Brighter light lowers resistance.',
  },
  ntc: {
    name: 'Thermistor',
    w: 84,
    h: 112,
    pins: [pin('1', -19, 50), pin('2', 19, 50)],
    categories: ['Inputs'],
    keywords: 'temperature sensor',
    help: '10 kΩ NTC temperature sensor. Use in a voltage divider. Higher temperature lowers resistance.',
  },
  slide: {
    name: 'Slide switch',
    w: 116,
    h: 84,
    pins: [pin('A', -38, 36), pin('C', 0, 36), pin('B', 38, 36)],
    categories: ['Inputs'],
    keywords: 'SPDT toggle switch',
    help: 'SPDT switch. The common pin C connects to either A or B.',
  },
  rgb: {
    name: 'RGB LED',
    w: 96,
    h: 120,
    pins: ['R', 'K', 'G', 'B'].map((n, i) => pin(n, i * 25 - 37.5, 55)),
    categories: ['Outputs'],
    label: { above: true },
    keywords: 'multicolor',
    help: 'Common cathode K. Connect K to ground and use a separate series resistor on R, G and B.',
  },
  diode: {
    name: 'Diode',
    w: 146,
    h: 40,
    pins: [pin('A', -68, 0), pin('K', 68, 0)],
    categories: ['Passives'],
    keywords: 'silicon',
    help: 'Silicon diode. Current flows from anode A to striped cathode K above approximately 0.7 V.',
  },
  meter: {
    name: 'Voltmeter',
    w: 148,
    h: 100,
    pins: [pin('+', -40, 44), pin('-', 40, 44)],
    categories: ['Boards & tools'],
    keywords: 'voltage probe multimeter',
    help: 'DC voltage probe. Reads + relative to − without loading the circuit. Dashes mean stopped or floating.',
  },
  supply: {
    name: '5 V terminal',
    w: 74,
    h: 84,
    pins: [pin('5V', 0, 36)],
    categories: ['Power & wiring'],
    label: { hidden: true },
    keywords: '5V power VCC',
    help: 'Power terminal connected to the board 5 V rail. All 5 V symbols share one net.',
  },
  ground: {
    name: 'Ground',
    w: 74,
    h: 84,
    pins: [pin('GND', 0, -36)],
    categories: ['Power & wiring'],
    keywords: 'GND',
    help: 'Connects to the board GND rail. All ground symbols share one net.',
  },
  servo: {
    name: 'Micro servo',
    w: 160,
    h: 142,
    pins: [pin('GND', -45, 65), pin('V+', 0, 65), pin('SIG', 45, 65)],
    categories: ['Outputs'],
    label: { above: true },
    keywords: 'motor pwm',
    help: 'Supply 5 V to V+ and GND. Send 1–2 ms high pulses to SIG for 0–180°. The example generates pulses directly in firmware.',
  },
  motor: {
    name: 'DC gearmotor',
    w: 144,
    h: 136,
    pins: [pin('+', -36, 62), pin('-', 36, 62)],
    categories: ['Outputs'],
    label: { above: true },
    keywords: 'dc motor gear',
    help: 'Reversible DC gearmotor. Apply voltage across + and −. Modeled as 50 Ω with 60 rpm at 5 V, unloaded. Use a separate supply path through contacts.',
  },
  relay: {
    name: '5 V relay',
    w: 146,
    h: 124,
    pins: [
      pin('A1', -35, -56),
      pin('A2', 35, -56),
      pin('NC', -48, 56),
      pin('COM', 0, 56),
      pin('NO', 48, 56),
    ],
    categories: ['Outputs'],
    keywords: 'spdt coil',
    help: 'SPDT relay. The 125 Ω coil between A1 and A2 pulls COM from NC to NO at 3.5 V. Ideal contacts, no delay.',
  },
  joystick: {
    name: 'Joystick',
    w: 174,
    h: 158,
    pins: ['GND', 'V+', 'X', 'Y', 'SW'].map((n, i) => pin(n, i * 35 - 70, 73)),
    categories: ['Inputs'],
    label: { above: true },
    keywords: 'analog stick',
    help: 'Dual 10 kΩ tracks. Connect V+ and GND, read X and Y on analog inputs. SW shorts to GND while held. Use INPUT_PULLUP.',
  },
  tilt: {
    name: 'Tilt switch',
    w: 92,
    h: 120,
    pins: [pin('1', -17, 54), pin('2', 17, 54)],
    categories: ['Inputs'],
    keywords: 'angle sensor',
    help: 'Tilt the switch by dragging vertically. The contact closes at +30° and above.',
  },
  reed: {
    name: 'Reed switch',
    w: 144,
    h: 60,
    pins: [pin('1', -66, 6), pin('2', 66, 6)],
    categories: ['Inputs'],
    keywords: 'magnetic sensor',
    help: 'Normally open magnetic switch. Click the glass capsule during playback to move the magnet.',
  },
  force: {
    name: 'Force sensor',
    w: 104,
    h: 140,
    pins: [pin('1', -13, 64), pin('2', 13, 64)],
    categories: ['Inputs'],
    keywords: 'pressure fsr',
    help: 'Force-sensitive resistor. Use in a divider. Drag vertically to increase or decrease applied force.',
  },
  seven: {
    name: '7-segment',
    w: 142,
    h: 178,
    pins: [
      ...['g', 'f', 'K', 'a', 'b'].map((n, i) => pin(n, i * 32 - 64, -84)),
      ...['e', 'd', 'c', 'dp'].map((n, i) => pin(n, i * 38 - 57, 84)),
    ],
    categories: ['Outputs'],
    keywords: 'seven segment digit display',
    help: 'Common cathode K to ground. Drive a–g and decimal point dp through separate resistors.',
  },
  ammeter: {
    name: 'Ammeter',
    w: 148,
    h: 100,
    pins: [pin('+', -40, 44), pin('-', 40, 44)],
    categories: ['Boards & tools'],
    keywords: 'current meter multimeter',
    help: 'Insert in series with a load. The 0.1 Ω shunt measures signed current flowing from + to −. Do not connect across the supply.',
  },
  probe: {
    name: 'Logic probe',
    w: 136,
    h: 64,
    pins: [pin('IN', -62, 0)],
    categories: ['Boards & tools'],
    keywords: 'logic digital tester',
    help: 'High-impedance probe referenced to ground. LOW ≤ 1.5 V, HIGH ≥ 3 V, ? between thresholds, Z floating.',
  },
  breadboard: {
    name: 'Mini breadboard',
    w: 256,
    h: 200,
    pins: list(140, (i) =>
      pin(
        String.fromCharCode(65 + (i % 10)) + (1 + Math.floor(i / 10)),
        (Math.floor(i / 10) - 6.5) * 17,
        ((i % 10) - 4.5) * 16 + (i % 10 >= 5 ? 11 : -11),
      ),
    ),
    categories: ['Power & wiring'],
    help: 'Each column connects A–E and F–J separately.',
  },
}
export const kinds = Object.keys(library) as Kind[]
export const isKind = (k: string): k is Kind => Object.hasOwn(library, k)
export const boardKinds = kinds.filter(isBoard)
