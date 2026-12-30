import { CONTROLLER } from './boards.ts'
import type { Circuit, Drives, Load, Solution } from './circuit.ts'
import { stampDevices, type Branch } from './devices.ts'
import { eliminate } from './linear.ts'
import { output, powered, sensor } from './modules.ts'

export type Solver = (drives: Drives, pressed?: Set<string>) => Solution

const LED_DROP = 2
const PULLUP_OHMS = 30000
const RELAY_PULL_IN_MA = 28
const SETTLE_PASSES = 16
/** Distinct electrical states kept per run. PWM alternates between very few. */
const CACHED_STATES = 256

/** One-shot solution. Use createSolver when a circuit is solved repeatedly. */
export function solve(c: Circuit, drives: Drives, pressed?: Set<string>) {
  return createSolver(c)(drives, pressed)
}

/**
 * Prepares a circuit for repeated solving. Wiring and parts must not change
 * afterwards. Drives, pressed buttons and device settings may change per call.
 */
export function createSolver(c: Circuit): Solver {
  const solveContacts = createContactSolver(c)
  const devices = c.devices ?? []
  const sensors = devices.filter((d) => sensor(d.kind))
  const cache = new Map<string, Solution>()

  function settle(drives: Drives, pressed: Set<string>) {
    let state = solveContacts(drives, pressed)
    if (!sensors.length) return state
    let previous = ''
    for (let pass = 0; pass < SETTLE_PASSES; pass++) {
      const signals: Drives = {}
      for (const { id, kind, value, echo } of sensors) {
        if (!sensor(kind) || !powered(state.volts, id)) continue
        const ground = state.volts[id + '.GND']!
        const level = ground + output(kind, value!, !!echo)
        signals[id + (kind === 'ranger' ? '.ECHO' : '.OUT')] = Math.min(
          level,
          state.volts[id + '.VCC']!,
        )
      }
      const key = JSON.stringify(signals)
      if (key === previous || (!previous && !Object.keys(signals).length))
        return state
      previous = key
      state = solveContacts({ ...drives, ...signals }, pressed)
    }
    throw Error('Sensor supply did not settle. Check VCC and GND.')
  }

  return (drives, pressed = new Set()) => {
    // Everything that may change between calls belongs in this key.
    const key = JSON.stringify([
      drives,
      [...pressed],
      devices.map((d) => [d.value, d.echo]),
    ])
    let state = cache.get(key)
    if (!state) {
      state = settle(drives, pressed)
      if (cache.size >= CACHED_STATES) cache.clear()
      cache.set(key, state)
    }
    return state
  }
}

function createContactSolver(c: Circuit) {
  const solveNetwork = createNetworkSolver(c)
  const relays = c.devices?.filter((d) => d.kind === 'relay') ?? []
  return (drives: Drives, pressed: Set<string>) => {
    // Resolve coils first with contacts open, then settle contact feedback.
    let state = solveNetwork(drives, pressed, [])
    if (!relays.length) return state
    let previous = ''
    for (let pass = 0; pass < SETTLE_PASSES; pass++) {
      const contacts = relays.map(({ id }): [string, string] => [
        id + '.COM',
        id + (state.loads[id].mA >= RELAY_PULL_IN_MA ? '.NO' : '.NC'),
      ])
      const key = JSON.stringify(contacts)
      if (key === previous) return state
      previous = key
      state = solveNetwork(drives, pressed, contacts)
    }
    throw Error('Relay contacts did not settle. Check feedback wiring.')
  }
}

type Nets = Map<string, string>
function root(nets: Nets, pin: string) {
  if (!nets.has(pin)) throw Error('Unknown pin ' + pin)
  let n = pin
  while (nets.get(n) !== n) n = nets.get(n)!
  nets.set(pin, n)
  return n
}
function fixedBranches(c: Circuit): Branch[] {
  const parts = Object.entries(c.parts).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  )
  return parts.map(([id, v]) => {
    if (
      !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(id) ||
      id === CONTROLLER ||
      (v !== 'led' && (!Number.isFinite(v) || v < 0.001 || v > 1e10))
    )
      throw Error('Invalid part or resistance outside 0.001 Ω–10 GΩ')
    return v === 'led'
      ? { a: id + '.A', b: id + '.K', led: id, r: 10 }
      : { a: id + '.1', b: id + '.2', r: v }
  })
}

function createNetworkSolver(c: Circuit) {
  const branches = fixedBranches(c)
  const joysticks = new Set(
    c.devices?.filter((d) => d.kind === 'joystick').map((d) => d.id),
  )
  // Permanent wiring, merged once and copied for each solution.
  let wiring: Nets | undefined
  function merge(drives: Drives) {
    const nets: Nets = new Map()
    for (const p of [
      ...Object.keys(drives),
      ...branches.flatMap((e) => [e.a, e.b]),
      ...(c.terminals ?? []),
    ])
      nets.set(p, p)
    for (const [a, b] of c.wires) nets.set(root(nets, a), root(nets, b))
    for (const p of nets.keys()) root(nets, p)
    return nets
  }
  return (
    drives: Drives,
    pressed: Set<string>,
    contacts: [string, string][],
  ): Solution => {
    if (!wiring || Object.keys(drives).some((p) => !wiring!.has(p)))
      wiring = merge(drives)
    const nets = new Map(wiring)
    const join = (a: string, b: string) => {
      nets.set(root(nets, a), root(nets, b))
    }
    for (const [a, b] of contacts) join(a, b)
    for (const id of pressed)
      if (joysticks.has(id)) join(id + '.SW', id + '.GND')
      else join(id + '.1', id + '.3')
    const edges = branches.map((e) => ({ ...e }))
    stampDevices(c.devices ?? [], edges, join)
    return solveNodes(c, drives, nets, edges)
  }
}

/** Modified nodal analysis with iterative diode conduction states. */
function solveNodes(
  c: Circuit,
  drives: Drives,
  nets: Nets,
  edges: Branch[],
): Solution {
  const fixed = new Map<string, number>()
  for (const [p, v] of Object.entries(drives)) {
    if (v === null) continue
    if (v === 'pullup') {
      edges.push({ a: CONTROLLER + '.5V', b: p, r: PULLUP_OHMS })
      continue
    }
    const n = root(nets, p)
    if (fixed.has(n) && fixed.get(n) !== v)
      throw Error('Short between drives at ' + p)
    fixed.set(n, v)
  }
  const owners = edges.map((e) => e.led ?? e.a.split('.')[0])
  for (const e of edges) {
    e.a = root(nets, e.a)
    e.b = root(nets, e.b)
  }
  const unknown = [...new Set(edges.flatMap((e) => [e.a, e.b]))]
    .filter((n) => !fixed.has(n))
    .sort()
  const idx = new Map(unknown.map((n, i) => [n, i]))
  const value = new Map(fixed)
  const V = (n: string) => value.get(n) ?? 0
  let active = new Set(edges.flatMap((e) => (e.led ? [e.led] : [])))
  function referenced(branches: Branch[]) {
    const nodes = new Set(fixed.keys())
    for (let prev = -1; prev !== nodes.size; ) {
      prev = nodes.size
      for (const { a, b } of branches) {
        if (nodes.has(a)) nodes.add(b)
        if (nodes.has(b)) nodes.add(a)
      }
    }
    return nodes
  }
  for (let pass = 0; ; pass++) {
    if (pass >= 64) throw Error('LED operating points did not converge')
    const rows = unknown.map(() => new Float64Array(unknown.length + 1))
    const conducting = edges.filter((e) => !e.led || active.has(e.led))
    const anchored = referenced(conducting)
    function stamp(a: string, b: string, g: number, drop: number) {
      const i = idx.get(a),
        j = idx.get(b)
      if (i === undefined) return
      rows[i][i] += g
      if (j !== undefined) rows[i][j] -= g
      rows[i][unknown.length] += g * (drop + (fixed.get(b) ?? 0))
    }
    for (const { a, b, r, led, drop = LED_DROP } of conducting) {
      stamp(a, b, 1 / r, led ? drop : 0)
      stamp(b, a, 1 / r, led ? -drop : 0)
    }
    // Set a numerical reference only on undriven islands. Never feed it back as measured voltage.
    unknown.forEach((n, i) => {
      if (!anchored.has(n)) rows[i][i] += 1e-12
    })
    const x = eliminate(rows)
    unknown.forEach((n, i) => value.set(n, x[i]))
    const next = new Set(active)
    for (const { a, b, led, drop = LED_DROP } of edges)
      if (led) {
        const d = V(a) - V(b) - drop
        if (d > 1e-9) next.add(led)
        if (d < -1e-9) next.delete(led)
      }
    if (next.size === active.size && [...next].every((id) => active.has(id)))
      break
    active = next
  }
  const leds: Record<string, number> = {}
  const loads: Record<string, Load> = {}
  const residual = new Map<string, number>()
  for (const [i, { a, b, r, led, drop = LED_DROP }] of edges.entries()) {
    const amps = led ? Math.max(0, V(a) - V(b) - drop) / r : (V(a) - V(b)) / r
    const id = owners[i]
    if (id !== CONTROLLER) {
      const before = Object.hasOwn(loads, id) ? loads[id] : { mA: 0, mW: 0 }
      loads[id] = {
        mA: Math.max(before.mA, Math.abs(amps) * 1000),
        mW: before.mW + amps * (V(a) - V(b)) * 1000,
      }
    }
    if (led) leds[led] = amps < 1e-10 ? 0 : amps * 1000
    residual.set(a, (residual.get(a) || 0) + amps)
    residual.set(b, (residual.get(b) || 0) - amps)
  }
  if (unknown.some((n) => Math.abs(residual.get(n) || 0) > 1e-7))
    throw Error('DC current balance failed')
  // A zero-current diode at threshold cannot establish an input level.
  const anchored = referenced(edges.filter((e) => !e.led || leds[e.led] > 0))
  const inputs: Record<string, number | null> = {}
  for (const [p, v] of Object.entries(drives))
    if (v === null || v === 'pullup')
      inputs[p] = anchored.has(root(nets, p)) ? V(root(nets, p)) : null
  const meters: Record<string, number | null> = {}
  for (const { kind, id } of c.devices ?? []) {
    if (kind === 'diode') delete leds[id]
    if (kind === 'probe') {
      const n = root(nets, id + '.IN')
      meters[id] = anchored.has(n) ? V(n) : null
    }
    if (kind === 'meter' || kind === 'ammeter' || kind === 'motor') {
      const plus = root(nets, id + '.+'),
        minus = root(nets, id + '.-')
      meters[id] =
        anchored.has(plus) && anchored.has(minus) ? V(plus) - V(minus) : null
      if (kind === 'ammeter' && meters[id] != null) meters[id] *= 10000
    }
    if (kind === 'relay') meters[id] = loads[id].mA >= RELAY_PULL_IN_MA ? 1 : 0
  }
  const volts: Record<string, number | null> = {}
  for (const p of nets.keys()) {
    const n = root(nets, p)
    volts[p] = anchored.has(n) ? V(n) : null
  }
  const currents = Object.values(leds)
  return {
    leds,
    volts,
    loads,
    meters,
    inputs,
    mA: currents.reduce((a, b) => a + b, 0),
    on: currents.some((i) => i >= 1),
    overload: currents.some((i) => i > 20),
  }
}
