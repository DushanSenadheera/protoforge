import {
  CONTROLLER,
  flash,
  isESP,
  revision,
  type Stimulus,
} from '@protoforge/core'
import type { Command, Message } from '@protoforge/simulator'
import { circuit, MAX_RUN_CYCLES, type Project } from '@protoforge/workspace'
import { useEffect, useMemo, useReducer, useRef } from 'react'
import { hosted } from '../hosting'
import { useNetwork } from '../network/network'
import { initialState, reduce } from './state'

/** 10 ms of virtual time. */
const BATCH_CYCLES = 160_000

/** Owns the worker of the current run. Every run gets a fresh worker. */
export function useSimulation(initial: Stimulus[] = []) {
  const net = useNetwork()
  const worker = useRef<Worker | null>(null)
  const [state, dispatch] = useReducer(reduce, initial, initialState)
  const { status, playing, events } = state
  const send = (command: Command) => worker.current?.postMessage(command)

  function terminate() {
    net.reset()
    worker.current?.terminate()
    worker.current = null
  }
  function stop(error = '') {
    terminate()
    dispatch({ type: 'reset', error })
  }
  function clear(events: Stimulus[] = []) {
    terminate()
    dispatch({ type: 'load-events', events })
  }
  useEffect(() => () => worker.current?.terminate(), [])

  function start(p: Project, replay: boolean) {
    stop()
    try {
      const wiring = circuit(p)
      const firmware = wiring.board && !isESP(wiring.board)
      if (firmware) {
        if (!p.hex || revision(p) !== p.built)
          throw Error(
            hosted
              ? 'Source changed. Load matching AVR HEX.'
              : 'Source changed. Compile or load matching AVR HEX.',
          )
        flash(p.hex)
      }
      const w = new Worker('/worker.js', { type: 'module' })
      worker.current = w
      dispatch({ type: 'started', replay })
      w.onerror = () => {
        if (worker.current === w) stop('Worker failed to load')
      }
      w.onmessage = ({ data }: MessageEvent<Message>) => {
        if (worker.current !== w) return
        if (data.type === 'error') terminate()
        if (data.type === 'done') net.reset()
        if (data.type === 'serial' && !replay) net.write(data.bytes)
        dispatch(data)
      }
      send({
        circuit: wiring,
        hex: p.hex,
        batch: BATCH_CYCLES,
        end: MAX_RUN_CYCLES,
        paced: true,
        schedule: replay ? events : [],
      })
    } catch (e) {
      stop(String(e))
    }
  }
  function toggle(p: Project) {
    if (status === 'Running') {
      if (net.connected && worker.current) net.toggle(worker.current, '')
      send('pause')
    } else if (status === 'Paused') {
      send('resume')
      dispatch({ type: 'resumed' })
    } else start(p, false)
  }
  const current = Object.values(state.leds).reduce((a, b) => a + b, 0)
  const high = useMemo(
    () => Object.keys(state.volts).filter((id) => (state.volts[id] ?? 0) >= 3),
    [state.volts],
  )
  const live = status === 'Running' && !playing
  return {
    ...state,
    current,
    high,
    /** Runs, pauses or resumes depending on status. */
    toggle,
    replay: (p: Project) => start(p, true),
    restart: (p: Project) => start(p, false),
    stop,
    clear,
    step: () => send('step'),
    button: (id: string, down: boolean) => send({ type: 'button', id, down }),
    adjust: (id: string, value: number) => send({ type: 'adjust', id, value }),
    drive: (pin: string, value: number) =>
      send({ type: 'adjust', id: CONTROLLER, pin, value }),
    network: {
      host: net.host,
      connected: net.connected,
      message: net.message,
      playing,
      allowed: live,
      toggle(address: string) {
        if (worker.current && live) net.toggle(worker.current, address)
      },
    },
  }
}
export type Simulation = ReturnType<typeof useSimulation>
