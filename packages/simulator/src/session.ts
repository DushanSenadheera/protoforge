import {
  avrBoards,
  canDrive,
  CLOCK_HZ,
  CONTROLLER,
  createSolver,
  DEFAULT_BOARD,
  flash,
  isESP,
  Motion,
  Ranger,
  validReply,
  validValue,
  type Circuit,
  type Device,
  type Drives,
  type Solution,
  type Solver,
  type Stimulus,
} from '@protoforge/core'
import { createAvr } from './avr.ts'
import type { Machine } from './machine.ts'
import { createPassive } from './passive.ts'
import type {
  Command,
  InputCommand,
  Message,
  RunCommand,
  Transition,
} from './protocol.ts'

const CYCLES_PER_MS = CLOCK_HZ / 1000
const MAX_BATCH = 500_000
const MAX_EDGES_PER_BATCH = 128
/** Interval between clock updates while nothing else changes. */
const CLOCK_INTERVAL = CLOCK_HZ / 20

type Post = (message: Message) => void

function createMachine(circuit: Circuit, hex: string): Machine {
  const board = circuit.board ?? DEFAULT_BOARD
  if (circuit.standalone || isESP(board)) return createPassive(circuit.board)
  const { limit, analogInputs } = avrBoards[board]
  return createAvr(flash(hex, limit), analogInputs)
}

function checkBudget({ batch, end, schedule = [] }: RunCommand) {
  if (
    !Number.isSafeInteger(batch) ||
    batch < 1 ||
    batch > MAX_BATCH ||
    !Number.isSafeInteger(end) ||
    end < 1
  )
    throw Error('Invalid budget')
  if (
    schedule.some(
      (e, i) =>
        !Number.isSafeInteger(e.cycle) ||
        e.cycle < 0 ||
        e.cycle < (schedule[i - 1]?.cycle ?? 0),
    )
  )
    throw Error('Invalid stimulus order')
}

/**
 * Accepts commands for one run and reports through `post`. Errors end the run
 * with an `error` message. Create a new session for every run.
 */
export function createSession(post: Post) {
  let run: Run | undefined
  return (command: Command) => {
    try {
      if (typeof command === 'object' && 'circuit' in command) {
        if (run) throw Error('A session accepts one run')
        run = new Run(command, post)
        run.start()
      } else run?.handle(command)
    } catch (e) {
      if (run) run.fail(e)
      else post({ type: 'error', message: String(e) })
    }
  }
}

class Run {
  private readonly post: Post
  private readonly circuit: Circuit
  private readonly machine: Machine
  private readonly solver: Solver
  private readonly motion: Motion
  private readonly rangers: { device: Device; timer: Ranger }[]
  private readonly batch: number
  private readonly end: number
  private readonly paced: boolean
  private readonly schedule: Stimulus[]
  private readonly pressed = new Set<string>()
  private readonly transitions: Transition[] = []

  private cursor = 0
  private previous: Drives = {}
  private running = false
  private origin = 0
  private clock = 0
  private timer: ReturnType<typeof setTimeout> | undefined
  private channel: MessageChannel | undefined

  // Charge in mA-cycles is accumulated before each change. Pin feedback uses
  // instantaneous states. The display receives one mean per paced batch.
  private charge: Record<string, number> = {}
  private levels: Record<string, number> = {}
  private integrated = 0
  private snapshot: Solution | undefined
  private sampled = false
  private peakLED = 0
  private peakResistor = 0

  constructor(command: RunCommand, post: Post) {
    checkBudget(command)
    const { circuit, hex, batch, end, paced, schedule = [] } = command
    const devices = circuit.devices ?? []
    this.post = post
    this.circuit = circuit
    this.machine = createMachine(circuit, hex)
    this.solver = createSolver(circuit)
    this.motion = new Motion(devices)
    this.rangers = devices
      .filter((d) => d.kind === 'ranger')
      .map((device) => ({ device, timer: new Ranger() }))
    this.batch = batch
    this.end = end
    this.paced = paced === true
    this.schedule = schedule
  }

  start() {
    this.settle(this.machine.read())
    this.resume()
  }

  handle(command: Exclude<Command, RunCommand>) {
    if (command === 'pause') this.pause()
    else if (command === 'step') {
      if (!this.running) this.pump(true)
    } else if (command === 'resume') {
      if (!this.running) this.resume()
    } else this.input(command)
  }

  fail(e: unknown) {
    this.halt()
    this.post({ type: 'error', message: String(e) })
  }

  private halt() {
    clearTimeout(this.timer)
    this.running = false
    this.channel?.port1.close()
    this.channel = undefined
  }

  private pause() {
    this.halt()
    const { cycles: cycle, pc } = this.machine
    this.post({ type: 'paused', cycle, pc })
  }

  private resume() {
    this.origin = performance.now() - this.machine.cycles / CYCLES_PER_MS
    this.running = true
    this.pump()
  }

  /** Applies a live or recorded input at the current cycle. */
  private input(event: InputCommand | Stimulus) {
    const { machine, circuit } = this
    const { id } = event
    const cycle = machine.cycles
    if ('reply' in event) {
      const { reply } = event
      if (id !== CONTROLLER || !validReply(reply) || !machine.receive)
        throw Error('Invalid network reply')
      machine.receive(reply + '\n')
      this.post({ type: 'reply', cycle, event: { id, reply, cycle } })
    } else if ('down' in event) {
      const { down } = event
      if (!circuit.buttons?.includes(id) || typeof down !== 'boolean')
        throw Error('Invalid button')
      if (down) this.pressed.add(id)
      else this.pressed.delete(id)
      this.settle(this.previous, { id, down, cycle })
    } else if (event.pin !== undefined) {
      const { pin, value } = event
      const { board } = circuit
      if (
        !board ||
        !isESP(board) ||
        id !== CONTROLLER ||
        !canDrive(board, pin) ||
        ![-1, 0, 1].includes(value) ||
        !machine.drive
      )
        throw Error('Invalid GPIO drive')
      machine.drive(pin, value)
      this.settle(machine.read(), { id, pin, value, cycle })
    } else {
      const { value } = event
      const device = circuit.devices?.find((d) => d.id === id)
      if (!device || !validValue(device.kind, value))
        throw Error('Invalid device setting')
      device.value = value
      this.settle(this.previous, { id, value, cycle })
    }
  }

  /** Solves the circuit after a change and feeds the result back to inputs. */
  private settle(pins: Drives, event?: Stimulus, peripheral = false) {
    const { machine, previous, transitions } = this
    const changes = Object.entries(pins).filter(
      ([p, v]) => previous[p] !== v && (v !== null || p in previous),
    )
    this.previous = pins
    if (!changes.length && !event && !peripheral) return
    const cycle = machine.cycles
    const state = this.solver(pins, this.pressed)
    for (const { device, timer } of this.rangers)
      timer.sample(cycle, state.volts, device.id, device.value!)
    this.motion.advance(cycle, state.volts)
    machine.feedback(state.inputs)
    this.trackPeaks(state)
    if (this.paced) {
      this.integrate()
      this.levels = state.leds
      if (!event && cycle > 0) {
        this.snapshot = state
        transitions.push({ cycle, changes, mA: state.mA })
        return
      }
    }
    if (event) this.flush()
    this.publish(state, { changes, event, drives: pins })
  }

  private trackPeaks({ leds, loads }: Solution) {
    for (const mA of Object.values(leds))
      this.peakLED = Math.max(this.peakLED, mA)
    for (const [id, load] of Object.entries(loads))
      if (typeof this.circuit.parts[id] === 'number')
        this.peakResistor = Math.max(this.peakResistor, load.mW)
  }

  private integrate() {
    const now = this.machine.cycles
    const dt = now - this.integrated
    for (const [id, mA] of Object.entries(this.levels))
      this.charge[id] = (this.charge[id] ?? 0) + mA * dt
    this.integrated = now
  }

  private publish(
    state: Solution,
    detail: Partial<Extract<Message, { type: 'edge' }>>,
  ) {
    const { peakLED, peakResistor } = this
    this.post({
      type: 'edge',
      cycle: this.machine.cycles,
      changes: [],
      ...state,
      ...detail,
      peakLED,
      peakResistor,
    })
  }

  /** Publishes transitions collected since the last sample, if any. */
  private flush(average?: Record<string, number>) {
    if (!this.snapshot) return false
    const transitions = this.transitions.splice(0)
    this.publish(this.snapshot, {
      changes: transitions.flatMap((t) => t.changes),
      transitions,
      ...(average && { average, drives: this.previous }),
    })
    this.snapshot = undefined
    return true
  }

  private applyDue() {
    const { machine, schedule } = this
    while (
      this.cursor < schedule.length &&
      schedule[this.cursor].cycle <= machine.cycles
    )
      this.input(schedule[this.cursor++])
    let changed = false
    for (const { device, timer } of this.rangers) {
      if (timer.next > machine.cycles) continue
      timer.advance(machine.cycles)
      device.echo = timer.high
      changed = true
    }
    if (changed) this.settle(this.previous, undefined, true)
  }

  private nextDeadline(limit: number) {
    let next = Math.min(limit, this.schedule[this.cursor]?.cycle ?? Infinity)
    for (const { timer } of this.rangers) next = Math.min(next, timer.next)
    return next
  }

  /** Runs one batch, then yields so that controls stay responsive. */
  private pump(step = false) {
    if (!this.running && !step) return
    try {
      const { machine } = this
      const began = machine.cycles
      const limit = Math.min(began + (step ? 1 : this.batch), this.end)
      let edges = 0
      while (machine.cycles < limit) {
        this.applyDue()
        const pins = machine.advance(this.nextDeadline(limit))
        if (!pins) continue
        if (this.paced && ++edges > MAX_EDGES_PER_BATCH)
          throw Error('GPIO trace limit exceeded (128 transitions per 10 ms)')
        this.settle(pins)
      }
      if (this.paced) this.sample(machine.cycles - began, edges)
      this.report()
      if (machine.cycles >= this.end) {
        this.halt()
        this.post({ type: 'done', cycle: machine.cycles })
      } else if (step) this.pause()
      else this.next()
    } catch (e) {
      this.fail(e)
    }
  }

  private sample(cycles: number, edges: number) {
    this.integrate()
    const average = Object.fromEntries(
      Object.entries(this.charge).map(([id, q]) => [id, q / cycles]),
    )
    if (
      !this.flush(average) &&
      this.sampled &&
      Object.keys(this.charge).length
    ) {
      const { cycles: cycle } = this.machine
      this.post({ type: 'steady', cycle, average: this.levels })
    }
    this.sampled = edges > 0
    this.charge = {}
  }

  private report() {
    const cycle = this.machine.cycles
    if (this.motion.enabled) {
      this.motion.advance(cycle)
      this.post({ type: 'motion', cycle, angles: this.motion.sample() })
    }
    const bytes = this.machine.drain()
    if (bytes.length) this.post({ type: 'serial', bytes, cycle })
  }

  private next() {
    const cycle = this.machine.cycles
    if (this.paced) {
      if (cycle - this.clock >= CLOCK_INTERVAL) {
        this.clock = cycle
        this.post({ type: 'clock', cycle })
      }
      this.timer = setTimeout(
        () => this.pump(),
        Math.max(0, this.origin + cycle / CYCLES_PER_MS - performance.now()),
      )
      return
    }
    // Message ports yield without the minimum delay of nested timers.
    if (!this.channel) {
      this.channel = new MessageChannel()
      this.channel.port1.onmessage = () => this.pump()
    }
    this.channel.port2.postMessage(null)
  }
}
