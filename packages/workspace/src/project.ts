import {
  adjustable,
  avrBoards,
  canDrive,
  checkTree,
  CLOCK_HZ,
  CONTROLLER,
  DEFAULT_BOARD,
  flash,
  isAVR,
  isBoard,
  isDevice,
  isESP,
  validReply,
  validValue,
  type Board,
  type Circuit,
  type Device,
  type Stimulus,
} from '@protoforge/core'
import { kinds, library } from './catalog.ts'
import { jacket, terminals } from './geometry.ts'
import type { Project, XY } from './types.ts'

export const MAX_PARTS = 200
export const MAX_EVENTS = 4096
export const MAX_BENDS = 100
/** One hour of virtual time. */
export const MAX_RUN_CYCLES = CLOCK_HZ * 3600
const MAX_WIRES = 500

export function boardOf(p: Project): Board | undefined {
  const k = p.parts.find((v) => v.id === CONTROLLER)?.kind
  return k && isBoard(k) ? k : undefined
}
/** Parts with a switch that is held during playback. */
const holdable = (kind: string) => kind === 'button' || kind === 'joystick'

/** Translates a project into its electrical description. Positions are ignored. */
export function circuit(p: Project): Circuit {
  const board = boardOf(p),
    standalone = !board
  if (
    standalone &&
    (!p.parts.some((v) => v.kind === 'supply') ||
      !p.parts.some((v) => v.kind === 'ground'))
  )
    throw Error('Add a board or both a 5 V terminal and ground.')
  const parts: Circuit['parts'] = {},
    wires: Circuit['wires'] = p.wires.map((w) => [w.a, w.b])
  const devices: Device[] = []
  for (const v of p.parts) {
    if (isDevice(v.kind))
      devices.push({ id: v.id, kind: v.kind, value: v.value })
    if (v.kind === 'supply') wires.push([v.id + '.5V', CONTROLLER + '.5V'])
    if (v.kind === 'ground') wires.push([v.id + '.GND', CONTROLLER + '.GND'])
    const link = (a: string, b: string) =>
      wires.push([v.id + '.' + a, v.id + '.' + b])
    if (v.kind === 'resistor') parts[v.id] = v.ohms
    if (v.kind === 'led') parts[v.id] = 'led'
    if (v.kind === 'button') {
      link('1', '2')
      link('3', '4')
    }
    if (v.kind === 'breadboard')
      for (const q of library.breadboard.pins) {
        const group = (q.name[0] < 'F' ? 'A' : 'F') + q.name.slice(1)
        if (group !== q.name) link(group, q.name)
      }
  }
  return {
    standalone,
    board,
    parts,
    devices,
    wires,
    terminals: [...terminals(p.parts).keys()],
    buttons: p.parts.filter((v) => holdable(v.kind)).map((v) => v.id),
  }
}
/** Checks untrusted project data. Returns the same object or throws. */
export function validate(p: Project) {
  checkEnvelope(p)
  const ids = new Set<string>()
  const claim = (id: string) => {
    if (typeof id !== 'string' || !ID.test(id) || ids.has(id)) return false
    ids.add(id)
    return true
  }
  checkParts(p, claim)
  checkWires(p, claim)
  if (p.events !== undefined) checkEvents(p, p.events)
  if (p.hex) checkFirmware(p)
  return p
}

const ID = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/
type Claim = (id: string) => boolean
const point = (q: XY) =>
  [q.x, q.y].every((x) => Number.isFinite(x) && Math.abs(x) < 1e8)

function checkEnvelope(p: Project) {
  if (
    JSON.stringify(p).length > 1_000_000 ||
    (p.version !== 1 && p.version !== 2) ||
    (p.version === 1 && p.files !== undefined) ||
    typeof p.name !== 'string' ||
    p.name.length > 100 ||
    ![p.hex, p.source, p.built].every(
      (s) => typeof s === 'string' && s.length <= 250_000,
    ) ||
    !Array.isArray(p.parts) ||
    p.parts.length > MAX_PARTS ||
    !Array.isArray(p.wires) ||
    p.wires.length > MAX_WIRES
  )
    throw Error('Invalid project or unsupported version')
  if (p.version === 2) checkTree(p.files!)
}

function checkParts(p: Project, claim: Claim) {
  for (const v of p.parts)
    if (
      !claim(v.id) ||
      !kinds.includes(v.kind) ||
      isBoard(v.kind) !== (v.id === CONTROLLER) ||
      (adjustable(v.kind) && !validValue(v.kind, v.value)) ||
      !point(v) ||
      ![0, 1, 2, 3].includes(v.r) ||
      !Number.isFinite(v.ohms) ||
      v.ohms <= 0
    )
      throw Error('Invalid component')
}

function checkWires(p: Project, claim: Claim) {
  const pins = terminals(p.parts)
  for (const w of p.wires)
    if (
      !claim(w.id) ||
      (w.color !== undefined && !jacket.includes(w.color)) ||
      !pins.has(w.a) ||
      !pins.has(w.b) ||
      w.a === w.b ||
      !Array.isArray(w.bends) ||
      w.bends.length > MAX_BENDS ||
      !w.bends.every(point)
    )
      throw Error('Invalid wiring')
}

function checkEvents(p: Project, events: Stimulus[]) {
  const board = boardOf(p)
  const kindOf = new Map(p.parts.map((v) => [v.id, v.kind]))
  function accepted(event: Stimulus) {
    if ('reply' in event)
      return (
        event.id === CONTROLLER &&
        !!board &&
        isAVR(board) &&
        validReply(event.reply)
      )
    const kind = kindOf.get(event.id) ?? ''
    if (!('value' in event))
      return holdable(kind) && typeof event.down === 'boolean'
    if (event.pin === undefined) return validValue(kind, event.value)
    return (
      event.id === CONTROLLER &&
      !!board &&
      isESP(board) &&
      canDrive(board, event.pin) &&
      [-1, 0, 1].includes(event.value)
    )
  }
  if (
    !Array.isArray(events) ||
    events.length > MAX_EVENTS ||
    !events.every(
      (event, i) =>
        accepted(event) &&
        Number.isSafeInteger(event.cycle) &&
        event.cycle >= (events[i - 1]?.cycle ?? 0) &&
        event.cycle <= MAX_RUN_CYCLES,
    )
  )
    throw Error('Invalid input recording')
}

function checkFirmware(p: Project) {
  const board = boardOf(p) ?? DEFAULT_BOARD
  if (isESP(board)) throw Error('ESP GPIO mode cannot load AVR firmware')
  flash(p.hex, avrBoards[board].limit)
}
