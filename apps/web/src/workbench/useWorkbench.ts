import {
  CONTROLLER,
  DEFAULT_BOARD,
  isAVR,
  isBoard,
  isESP,
  revision,
} from '@protoforge/core'
import {
  boardOf,
  library,
  make,
  MAX_PARTS,
  terminals,
  validate,
  type Kind,
  type Part,
  type Project,
  type Wire,
  type XY,
} from '@protoforge/workspace'
import { useEffect, useRef, useState } from 'react'
import { useSimulation } from '../simulation/useSimulation'
import { blinkProject } from './examples'
import type { Firmware } from './firmware'
import { loadSaved, readFile, save } from './storage'
import { useCompiler } from './useCompiler'

const UNDO_STEPS = 80
const noFirmware = { hex: '', built: '' }

function openInitial(fw: Firmware) {
  try {
    return { project: loadSaved() ?? blinkProject(fw), warning: '' }
  } catch {
    return {
      project: blinkProject(fw),
      warning: 'Could not open saved data. Export edits before leaving.',
    }
  }
}

/** Project editing: history, selection, persistence, builds and the run. */
export function useWorkbench(fw: Firmware) {
  const [initial] = useState(() => openInitial(fw))
  const [project, setProject] = useState(initial.project)
  const [warning, warn] = useState(initial.warning)
  const [saved, setSaved] = useState(false)
  const [selected, select] = useState('')
  const [wiring, setWiring] = useState(false)
  // Changes with every opened project, to refit the view and reset the editor.
  const [opened, setOpened] = useState(0)
  const undone = useRef<Project[]>([])
  const past = useRef<Project[]>([])
  const simulation = useSimulation(initial.project.events)
  const compiler = useCompiler()

  const kind = boardOf(project)
  const avr = kind && isAVR(kind) ? kind : undefined
  const esp = kind && isESP(kind) ? kind : undefined
  const part = project.parts.find((v) => v.id === selected)
  const wire = project.wires.find((v) => v.id === selected)
  const ready = !!project.hex && revision(project) === project.built

  function snapshot(): Project {
    const { events, dropped } = simulation
    return {
      ...project,
      events: events.length && !dropped ? events : undefined,
    }
  }
  /**
   * Validates and applies an edit. Electrical edits end the run. Recorded
   * inputs belong to the previous circuit, so only opened projects keep them.
   */
  function commit(next: Project, electrical = true, keepEvents = false) {
    if (!keepEvents && next.events) next = { ...next, events: undefined }
    try {
      validate(next)
    } catch (e) {
      warn(String(e))
      return
    }
    compiler.cancel()
    if (electrical) simulation.clear(next.events)
    past.current = [...past.current.slice(1 - UNDO_STEPS), snapshot()]
    undone.current = []
    setProject(next)
    warn('')
  }
  function travel(from: typeof past, to: typeof past) {
    const next = from.current.pop()
    if (!next) return
    to.current.push(snapshot())
    compiler.cancel()
    simulation.clear(next.events)
    setProject(next)
    select('')
    setWiring(false)
    warn('')
  }
  function open(next: Project) {
    setOpened((n) => n + 1)
    commit(next, true, true)
    select('')
    setWiring(false)
  }
  const updatePart = (target: Part, change: Partial<Part>, electrical = true) =>
    commit(
      {
        ...project,
        parts: project.parts.map((v) =>
          v === target ? { ...v, ...change } : v,
        ),
      },
      electrical,
    )
  const updateWire = (target: Wire, change: Partial<Wire>) =>
    commit(
      {
        ...project,
        wires: project.wires.map((w) =>
          w === target ? { ...w, ...change } : w,
        ),
      },
      false,
    )

  /** Replaces the controller model and keeps wires whose pins still exist. */
  function switchBoard(k: Kind) {
    if (k === kind) return true
    const parts = project.parts.map((v) =>
      v.id === CONTROLLER ? { ...v, kind: k } : v,
    )
    const pins = terminals(parts)
    const wires = project.wires.filter((w) => pins.has(w.a) && pins.has(w.b))
    const lost = project.wires.length - wires.length
    if (
      lost &&
      !confirm(
        `Switch to ${library[k].name}? This removes ${lost} incompatible wire(s).`,
      )
    )
      return false
    commit({ ...project, parts, wires, ...noFirmware })
    return true
  }
  /** Adds a part and selects it. Returns whether the project has it now. */
  function add(k: Kind, at: XY) {
    if (isBoard(k) && kind) {
      if (!switchBoard(k)) return false
      select(CONTROLLER)
      return true
    }
    if (project.parts.length >= MAX_PARTS) {
      warn(`Project limit is ${MAX_PARTS} parts.`)
      return false
    }
    const id = isBoard(k)
      ? CONTROLLER
      : k[0].toUpperCase() + crypto.randomUUID()
    commit({
      ...project,
      ...(isBoard(k) && k !== DEFAULT_BOARD ? noFirmware : {}),
      parts: [...project.parts, make(k, id, at)],
    })
    select(id)
    return true
  }
  function rotate() {
    if (part) updatePart(part, { r: (part.r + 1) % 4 }, false)
  }
  function setResistance(ohms: number) {
    if (!Number.isFinite(ohms) || ohms <= 0)
      return warn('Resistance must be positive.')
    if (part && ohms !== part.ohms) updatePart(part, { ohms })
  }
  function remove() {
    if (!part && !wire) return
    commit({
      ...project,
      ...(part?.id === CONTROLLER ? noFirmware : {}),
      parts: project.parts.filter((v) => v !== part),
      wires: project.wires.filter(
        (v) =>
          v !== wire && ![v.a, v.b].some((t) => t.startsWith(selected + '.')),
      ),
    })
    select('')
  }
  async function build() {
    simulation.clear()
    warn('')
    try {
      const hex = await compiler.compile(project, kind ?? DEFAULT_BOARD)
      if (hex === undefined) return
      commit(validate({ ...project, hex, built: revision(project) }))
      const custom = kind && kind !== DEFAULT_BOARD
      compiler.report('Compiled for ' + (custom ? library[kind].name : 'Uno'))
    } catch (e) {
      compiler.report(String(e), true)
      warn('Build failed · See Code for diagnostics')
    }
  }
  async function openFile(input: HTMLInputElement) {
    try {
      const content = await readFile(input)
      if (content !== undefined) open(validate(JSON.parse(content)))
    } catch (e) {
      warn('Load failed · ' + String(e))
    }
  }
  async function loadHex(input: HTMLInputElement) {
    try {
      const hex = await readFile(input)
      if (hex !== undefined)
        commit(validate({ ...project, hex, built: revision(project) }))
    } catch (e) {
      simulation.stop()
      warn('Load failed · ' + String(e))
    }
  }

  useEffect(() => {
    // Keep unreadable saved data until the first edit.
    if (initial.warning && project === initial.project) return
    try {
      save(snapshot())
      setSaved(true)
    } catch {
      setSaved(false)
      warn('Local save unavailable. Export a JSON copy.')
    }
  }, [project, simulation.events, simulation.dropped])

  const undo = () => travel(past, undone)
  const redo = () => travel(undone, past)
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.target as Element)?.matches('input,textarea,select')) return
      const key = e.key.toLowerCase()
      if (e.metaKey || e.ctrlKey) {
        if (key !== 'z') return
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (key === 'r') rotate()
      else if (key === 'backspace' || key === 'delete') remove()
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  })

  return {
    fw,
    project,
    simulation,
    compiler,
    /** Controller kind, narrowed by family. */
    kind,
    avr,
    esp,
    boardName: library[kind ?? DEFAULT_BOARD].name,
    ready,
    part,
    wire,
    selected,
    select,
    wiring,
    setWiring,
    opened,
    saved,
    warning,
    warn,
    snapshot,
    commit,
    open,
    add,
    updatePart,
    updateWire,
    rotate,
    setResistance,
    remove,
    build,
    openFile,
    loadHex,
    undo,
    redo,
    canUndo: past.current.length > 0,
    canRedo: undone.current.length > 0,
  }
}
export type Workbench = ReturnType<typeof useWorkbench>
