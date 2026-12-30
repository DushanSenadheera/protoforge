import {
  CLOCK_HZ,
  CONTROLLER,
  type Load,
  type Stimulus,
} from '@protoforge/core'
import type { EdgeMessage, Message, SerialByte } from '@protoforge/simulator'
import { MAX_EVENTS } from '@protoforge/workspace'

const SERIAL_HISTORY = 4096
const LOG_LINES = 80

type Readings = Record<string, number | null>
export type SimulationState = {
  status: 'Ready' | 'Running' | 'Paused' | 'Stopped'
  cycle: number
  pc: number
  /** Mean LED currents in mA. */
  leds: Record<string, number>
  volts: Readings
  loads: Record<string, Load>
  meters: Readings
  pins: Readings
  angles: Record<string, number>
  /** Settings changed during the run, by part ID or GPIO name. */
  values: Record<string, number>
  pressed: string[]
  overload: string
  error: string
  log: string[]
  serial: SerialByte[]
  /** Replaying recorded inputs instead of recording them. */
  playing: boolean
  events: Stimulus[]
  dropped: boolean
}
export type SimulationAction =
  | Message
  | { type: 'reset'; error?: string }
  | { type: 'started'; replay: boolean }
  | { type: 'resumed' }
  | { type: 'load-events'; events: Stimulus[] }

export function initialState(events: Stimulus[] = []): SimulationState {
  return {
    status: 'Ready',
    cycle: 0,
    pc: 0,
    leds: {},
    volts: {},
    loads: {},
    meters: {},
    pins: {},
    angles: {},
    values: {},
    pressed: [],
    overload: '',
    error: '',
    log: [],
    serial: [],
    playing: false,
    events,
    dropped: false,
  }
}

/** Pure projection of worker messages. Never decides electrical state. */
export function reduce(
  s: SimulationState,
  a: SimulationAction,
): SimulationState {
  switch (a.type) {
    case 'reset':
      return {
        ...initialState(s.events),
        dropped: s.dropped,
        error: a.error ?? '',
      }
    case 'load-events':
      return initialState(a.events)
    case 'started':
      return {
        ...initialState(a.replay ? s.events : []),
        dropped: a.replay && s.dropped,
        playing: a.replay,
        status: 'Running',
      }
    case 'resumed':
      return { ...s, status: 'Running' }
    case 'error':
      return reduce(s, { type: 'reset', error: a.message })
    case 'clock':
      return { ...s, cycle: a.cycle }
    case 'paused':
      return { ...s, cycle: a.cycle, status: 'Paused', pc: a.pc }
    case 'done':
      return { ...s, cycle: a.cycle, status: 'Stopped' }
    case 'steady':
      return { ...s, cycle: a.cycle, leds: a.average }
    case 'motion':
      return { ...s, cycle: a.cycle, angles: a.angles }
    case 'serial':
      return {
        ...s,
        cycle: a.cycle,
        serial: [...s.serial, ...a.bytes].slice(-SERIAL_HISTORY),
      }
    case 'reply':
      return record({ ...s, cycle: a.cycle }, a.event)
    case 'edge':
      return edge(record(s, a.event), a)
  }
}

function record(s: SimulationState, event?: Stimulus): SimulationState {
  if (!event || s.playing) return s
  if (s.events.length >= MAX_EVENTS) return { ...s, dropped: true }
  return { ...s, events: [...s.events, event] }
}

function edge(s: SimulationState, m: EdgeMessage): SimulationState {
  const { event } = m
  const next: SimulationState = {
    ...s,
    cycle: m.cycle,
    leds: m.average ?? m.leds,
    volts: m.volts,
    loads: m.loads,
    meters: m.meters,
    pins: { ...s.pins, ...levels(m), ...m.inputs },
    overload: warnings(m),
    log: [...describe(m), ...s.log].slice(0, LOG_LINES),
  }
  if (!event || 'reply' in event) return next
  if ('value' in event)
    next.values = { ...s.values, [event.pin ?? event.id]: event.value }
  else {
    const others = s.pressed.filter((id) => id !== event.id)
    next.pressed = event.down ? [...others, event.id] : others
  }
  return next
}

/** A pull-up has no level of its own. The solved input replaces it. */
function levels({ changes }: EdgeMessage): Readings {
  return Object.fromEntries(
    changes.map(([pin, v]) => [pin, v === 'pullup' ? null : v]),
  )
}

function warnings({ peakLED, peakResistor }: EdgeMessage) {
  const active: string[] = []
  if (peakLED > 20)
    active.push('LED peak ' + peakLED.toFixed(1) + ' mA exceeds 20 mA')
  if (peakResistor > 250)
    active.push('Resistor peak ' + peakResistor.toFixed(1) + ' mW exceeds ¼ W')
  return active.join(' · ')
}

/** Log lines for one message, newest first. */
function describe(m: EdgeMessage) {
  const input = m.event && describeInput(m.event)
  return (m.transitions ?? [m])
    .map(({ cycle, changes, mA }) => {
      const summary =
        input ??
        changes
          .map(([pin, v]) => {
            const level = v === null ? 'Z' : typeof v === 'string' ? v : v + 'V'
            return pin.replace(CONTROLLER + '.', '') + ' ' + level
          })
          .join('  ')
      return `${(cycle / CLOCK_HZ).toFixed(6)} s   ${summary}   ${mA.toFixed(2)} mA`
    })
    .reverse()
}
function describeInput(event: Stimulus) {
  if ('reply' in event) return undefined
  if ('down' in event)
    return event.id.slice(0, 6) + (event.down ? ' pressed' : ' released')
  return (event.pin ?? event.id.slice(0, 6)) + ' → ' + event.value
}
