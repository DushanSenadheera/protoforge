import {
  CONTROLLER,
  espBoards,
  type ESP,
  type Voltages,
} from '@protoforge/core'
import type { Kind, XY } from '@protoforge/workspace'
import {
  Activity,
  CodeXml,
  Grid2X2,
  PanelLeft,
  PanelRight,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Materials } from './art/materials'
import { Canvas } from './canvas/Canvas'
import { CodePanel } from './panels/CodePanel'
import { Console, type Monitor } from './panels/Console'
import { Header } from './panels/Header'
import { Inspector } from './panels/Inspector'
import { LibraryPanel, noFilters } from './panels/LibraryPanel'
import { useAlarm } from './simulation/useAlarm'
import type { ExampleEntry } from './workbench/examples'
import type { Firmware } from './workbench/firmware'
import { useWorkbench } from './workbench/useWorkbench'

/** Side panels share the screen above this width and overlay it below. */
const NARROW = 760
const narrow = () => innerWidth < NARROW

/** Names the first ESP input above its modeled range. */
function overvoltage(board: ESP | undefined, volts: Voltages) {
  if (!board) return ''
  const { analogInputs = [], analogMax = 3.3 } = espBoards[board]
  const exceeded = Object.entries(volts).find(([id, v]) => {
    const [part, pin] = id.split('.')
    if (part !== CONTROLLER || v === null) return false
    if (analogInputs.includes(pin)) return v > analogMax + 0.01
    return pin.startsWith('IO') && v > 3.31
  })
  return exceeded
    ? exceeded[0].split('.')[1] + ' exceeds the modeled input range.'
    : ''
}

/** Lays out the panels and connects them to the workbench. */
export function App({ fw }: { fw: Firmware }) {
  const bench = useWorkbench(fw)
  const { project, simulation, part, wire } = bench
  const alarm = useAlarm(
    project.parts,
    simulation.volts,
    simulation.status === 'Running',
  )
  const [left, setLeft] = useState(!narrow())
  const [right, setRight] = useState(innerWidth >= 1050)
  const [tab, setTab] = useState<'Code' | 'Inspector'>('Code')
  const [monitor, setMonitor] = useState<Monitor>('GPIO')
  const [expanded, setExpanded] = useState(true)
  const [filters, setFilters] = useState(noFilters)
  const center = useRef<XY>({ x: 0, y: 0 })

  function select(id: string) {
    bench.select(id)
    if (id) setTab('Inspector')
    if (narrow()) setLeft(false)
  }
  function add(kind: Kind, at = center.current) {
    if (!bench.add(kind, at)) return
    setTab('Inspector')
    if (narrow()) setLeft(false)
  }
  function showMonitor(name: Monitor) {
    setMonitor(name)
    setExpanded(true)
  }
  function openExample(entry: ExampleEntry) {
    const built = entry.sketch ? fw[entry.sketch] : undefined
    bench.open(entry.create(built?.hex ?? '', built?.sketch ?? ''))
    setTab('Code')
    if (entry.select) select(entry.select)
    if (entry.monitor) showMonitor(entry.monitor)
    if (!narrow()) setRight(true)
  }
  const message =
    bench.warning ||
    simulation.error ||
    simulation.overload ||
    overvoltage(bench.esp, simulation.volts)
  return (
    <>
      <Materials />
      <Header bench={bench} onOpen={() => setTab('Code')} />
      <main>
        {left && (
          <LibraryPanel
            bench={bench}
            filters={filters}
            setFilters={setFilters}
            select={select}
            add={add}
            openExample={openExample}
            startWire={() => {
              bench.setWiring(true)
              if (narrow()) setLeft(false)
            }}
            hide={() => setLeft(false)}
          />
        )}
        <section>
          <div className="bar">
            {!left && (
              <button
                title="Components"
                onClick={() => {
                  setLeft(true)
                  if (narrow()) setRight(false)
                }}
              >
                <PanelLeft />
              </button>
            )}
            <span className="title">
              <Grid2X2 /> Workspace
            </span>
            <small>
              {project.parts.length} parts · {project.wires.length} wires
            </small>
            <div className="spacer" />
            {project.parts.some((v) => v.kind === 'buzzer') && (
              <button className="chosen" onClick={alarm.toggle}>
                {alarm.sound ? 'Mute buzzer' : 'Enable sound'}
              </button>
            )}
            {part && (
              <button title="Rotate (R)" onClick={bench.rotate}>
                <RotateCw />
              </button>
            )}
            {(part || wire) && (
              <button title="Delete" onClick={bench.remove}>
                <Trash2 />
              </button>
            )}
            <button
              title="Toggle code and inspector"
              onClick={() => {
                setRight(!right)
                if (narrow()) setLeft(false)
              }}
            >
              <PanelRight />
            </button>
          </div>
          <Canvas
            p={project}
            selected={bench.selected}
            select={select}
            add={add}
            view={bench.opened}
            center={center}
            wiring={bench.wiring}
            mode={bench.setWiring}
            change={bench.commit}
            simulation={simulation}
          />
          {message && (
            <div role="alert" className="alert">
              {message}
            </div>
          )}
          <Console
            bench={bench}
            monitor={monitor}
            show={showMonitor}
            expanded={expanded}
            toggle={() => setExpanded(!expanded)}
          />
        </section>
        {right && (
          <aside className="right">
            <div className="tabs">
              <button
                className={tab === 'Code' ? 'tab' : ''}
                onClick={() => setTab('Code')}
              >
                <CodeXml />
                Code
              </button>
              <button
                className={tab === 'Inspector' ? 'tab' : ''}
                onClick={() => setTab('Inspector')}
              >
                <SlidersHorizontal />
                Inspector
              </button>
            </div>
            {/* Kept mounted to preserve the cursor and scroll position. */}
            <div className="code" hidden={tab !== 'Code'}>
              <CodePanel bench={bench} add={add} />
            </div>
            {tab === 'Inspector' && (
              <div className="inspect">
                <Inspector bench={bench} select={select} />
              </div>
            )}
            <div className="meter">
              <Activity /> Total LED current{' '}
              <b>{simulation.current.toFixed(2)} mA</b>
            </div>
            <p className="note">
              {bench.avr
                ? '5 V AVR · 30 kΩ pull-ups'
                : bench.esp
                  ? 'Manual GPIO · 3.3 V'
                  : 'Standalone DC · ideal rails'}{' '}
              · During playback, drag the dial or sensors vertically and click
              switches.
            </p>
          </aside>
        )}
      </main>
    </>
  )
}
