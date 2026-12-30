/** Board profiles. Adding an entry here is the first step of docs/guides/adding-boards.md. */
type BoardProfile = {
  name: string
  /** Analog pins without a digital port, by terminal name (`A6`). */
  analogInputs?: readonly string[]
}
export type AvrProfile = BoardProfile & {
  /** Arduino CLI fully qualified board name. Doubles as the compiler allowlist. */
  target: string
  /** Application flash in bytes, excluding the bootloader. */
  limit: number
}
export type EspProfile = BoardProfile & {
  /** GPIO numbers per header row. */
  rows: readonly (readonly number[])[]
  /** Highest modeled voltage on an analog input. */
  analogMax?: number
  /** Relates printed pin names to GPIO numbers when they differ. */
  pinNote?: string
}
const avr = <K extends string>(boards: Record<K, AvrProfile>) => boards
const esp = <K extends string>(boards: Record<K, EspProfile>) => boards

export const avrBoards = avr({
  uno: { name: 'Arduino Uno R3', target: 'arduino:avr:uno', limit: 32256 },
  unomini: {
    name: 'Arduino Uno Mini',
    target: 'arduino:avr:unomini',
    limit: 32256,
  },
  unowifi: {
    name: 'Arduino Uno WiFi',
    target: 'arduino:avr:unowifi',
    limit: 32256,
  },
  nano: {
    name: 'Arduino Nano',
    target: 'arduino:avr:nano:cpu=atmega328',
    limit: 30720,
    analogInputs: ['A6', 'A7'],
  },
})
export const espBoards = esp({
  esp8266: {
    name: 'ESP8266 D1 mini',
    rows: [
      [16, 5, 4, 0, 2],
      [14, 12, 13, 15, 3, 1],
    ],
    analogInputs: ['A0'],
    analogMax: 3.2,
    pinNote: 'D0–D8 map to GPIO 16, 5, 4, 0, 2, 14, 12, 13, 15.',
  },
  esp32: {
    name: 'ESP32 DevKitC V4',
    rows: [
      [36, 39, 34, 35, 32, 33, 25, 26, 27, 14, 12, 13],
      [23, 22, 1, 3, 21, 19, 18, 5, 17, 16, 4, 0, 2, 15],
    ],
  },
  esp32c3: {
    name: 'ESP32-C3 DevKitM-1',
    rows: [
      [2, 3, 0, 1, 10],
      [21, 20, 9, 8, 7, 6, 5, 4, 18, 19],
    ],
  },
})
export type AVR = keyof typeof avrBoards
export type ESP = keyof typeof espBoards
export type Board = AVR | ESP

/**
 * Part ID of the controller in every project and netlist. Kept as `uno` for all
 * models so existing project files and wires stay valid.
 */
export const CONTROLLER = 'uno'
/** Virtual clock shared by every run, including runs without firmware. */
export const CLOCK_HZ = 16_000_000
export const DEFAULT_BOARD = 'uno' satisfies AVR

export function isAVR(k: string): k is AVR {
  return Object.hasOwn(avrBoards, k)
}
export function isESP(k: string): k is ESP {
  return Object.hasOwn(espBoards, k)
}
export function isBoard(k: string): k is Board {
  return isAVR(k) || isESP(k)
}
/** GPIO 34 and above are input only on the ESP32. */
export function canDrive(k: ESP, pin: string) {
  return espBoards[k].rows.flat().some((n) => n < 34 && pin === 'IO' + n)
}
