import {
  avrBoards,
  isAVR,
  isESP,
  isModule,
  powered,
  sensor,
  type Module,
} from '@protoforge/core'
import {
  jacketNames,
  library,
  starters,
  type Kind,
  type Part,
  type Wire,
} from '@protoforge/workspace'
import { Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Image } from '../art/Art'
import type { Simulation } from '../simulation/useSimulation'
import type { Workbench } from '../workbench/useWorkbench'
import { DeviceSettings } from './DeviceSettings'
import { GpioPanel } from './GpioPanel'
import { Measurements, voltage } from './Measurements'

type Select = (id: string) => void

/** Properties and live readings of the selected part or wire. */
export function Inspector({
  bench,
  select,
}: {
  bench: Workbench
  select: Select
}) {
  const { part, wire } = bench
  if (part) return <PartInspector bench={bench} part={part} select={select} />
  if (wire) return <WireInspector bench={bench} wire={wire} />
  return <p>Select a part or wire on the canvas.</p>
}

function pinName(parts: Part[], terminal: string) {
  const [id, pin] = terminal.split('.')
  const v = parts.find((v) => v.id === id)
  return (v ? library[v.kind].name : id) + ' · ' + pin
}

/** Live readings specific to one kind. Other kinds need no entry. */
const readings: Partial<
  Record<Kind, (id: string, s: Simulation) => ReactNode>
> = {
  servo: (id, s) => <p>Shaft · {s.angles[id]?.toFixed(1) ?? '—'}°</p>,
  motor: (id, s) => (
    <p>No-load speed · {((s.meters[id] ?? 0) * 12).toFixed(1)} rpm</p>
  ),
  relay: (id, s) => <p>Common → {s.meters[id] ? 'NO' : 'NC'}</p>,
  seven: (id, s) => (
    <p>
      Lit segments ·{' '}
      {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp']
        .filter((k) => s.leds[id + '.' + k] >= 1)
        .join(', ') || 'none'}
    </p>
  ),
  ammeter: (id, s) => <p>Current · {s.meters[id]?.toFixed(3) ?? '—'} mA</p>,
  meter: (id, s) => (
    <p>
      Reading · {s.meters[id] == null ? '—' : s.meters[id].toFixed(3) + ' V'}
    </p>
  ),
  rgb: (id, s) =>
    ['R', 'G', 'B'].map((c) => (
      <p key={c}>
        {c} · {(s.leds[id + '.' + c] ?? 0).toFixed(2)} mA
      </p>
    )),
  led: (id, s) => (
    <p>
      {s.leds[id] >= 1 ? 'ON' : 'OFF'} · {(s.leds[id] ?? 0).toFixed(2)} mA · A
      anode / K cathode
    </p>
  ),
}

function PartInspector({
  bench,
  part,
  select,
}: {
  bench: Workbench
  part: Part
  select: Select
}) {
  const { project, simulation: s } = bench
  const { kind, id } = part
  const { name, help } = library[kind]
  const live = s.status === 'Running' || s.status === 'Paused'
  const attached = project.wires.filter((v) =>
    [v.a, v.b].some((t) => t.startsWith(id + '.')),
  )
  return (
    <>
      <Image kind={kind} />
      <h3>{name}</h3>
      <p>
        #{project.parts.indexOf(part) + 1} · Rotation {part.r * 90}°
      </p>
      {isESP(kind) && <GpioPanel kind={kind} simulation={s} />}
      {isAVR(kind) && <p>{avrBoards[kind].target}</p>}
      {id === 'Sensor' && <LessonHint bench={bench} />}
      {help && <p>{help}</p>}
      {isAVR(kind) && (
        <p>
          ATmega328P · 16 MHz · 5 V<br />~ PWM · L follows D13. Press the red
          reset button during playback to restart the sketch.
        </p>
      )}
      {isModule(kind) && <ModuleWiring kind={kind} id={id} s={s} />}
      <DeviceSettings
        kind={kind}
        value={s.values[id] ?? part.value ?? 0}
        locked={s.playing}
        change={(value) => {
          if (live) s.adjust(id, value)
          else bench.updatePart(part, { value })
        }}
      />
      {kind === 'joystick' && (
        <button
          className="load"
          disabled={s.playing || !live}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            s.button(id, true)
          }}
          onLostPointerCapture={() => s.button(id, false)}
        >
          Hold stick switch
        </button>
      )}
      {readings[kind]?.(id, s)}
      {kind === 'resistor' && (
        <label>
          Resistance (Ω)
          <input
            type="number"
            min="0.01"
            key={id + part.ohms}
            defaultValue={part.ohms}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            onBlur={(e) => {
              bench.setResistance(e.target.valueAsNumber)
              e.target.value = String(part.ohms)
            }}
          />
        </label>
      )}
      <Measurements part={part} volts={s.volts} load={s.loads[id]} />
      <div className="overline">Connections</div>
      {attached.map((v) => (
        <button key={v.id} onClick={() => select(v.id)}>
          {pinName(project.parts, v.a)} → {pinName(project.parts, v.b)}
        </button>
      ))}
    </>
  )
}

/** Shown while a beginner project still runs its original sketch. */
function LessonHint({ bench: { project, fw } }: { bench: Workbench }) {
  const lesson = starters.find(
    (x) => x.name === project.name && fw[x.id]?.sketch === project.source,
  )
  return lesson ? (
    <p>
      <b>{lesson.hint}</b>
    </p>
  ) : null
}

function signalWiring(kind: Module) {
  if (kind === 'ranger') return 'TRIG and ECHO → two digital pins'
  if (kind === 'pir') return 'OUT → digital input'
  return sensor(kind) ? 'OUT → A0–A5' : 'IN → digital output'
}
function ModuleWiring({
  kind,
  id,
  s,
}: {
  kind: Module
  id: string
  s: Simulation
}) {
  return (
    <div className="settings">
      <b>Wiring</b>
      <p>
        VCC → 5V · GND → GND
        <br />
        {signalWiring(kind)}
      </p>
      {s.status === 'Ready'
        ? 'Run, then try the controls.'
        : powered(s.volts, id)
          ? 'Powered · 5 V'
          : 'Check the supply wires'}
    </div>
  )
}

function WireInspector({ bench, wire }: { bench: Workbench; wire: Wire }) {
  const { project, simulation, updateWire, remove } = bench
  return (
    <>
      <h3>Jumper wire</h3>
      <p>
        {pinName(project.parts, wire.a)} → {pinName(project.parts, wire.b)}
      </p>
      <p>
        Drag a bend to reroute the jumper. Double-click a wire to insert a bend.
      </p>
      <p>Net voltage · {voltage(simulation.volts[wire.a])}</p>
      <div className="overline">Insulation color</div>
      <div className="swatches">
        {Object.entries(jacketNames).map(([name, color]) => (
          <button
            key={color}
            title={name}
            style={{ backgroundColor: color }}
            aria-pressed={wire.color === color}
            onClick={() => updateWire(wire, { color })}
          />
        ))}
      </div>
      {wire.bends.length > 0 && (
        <button onClick={() => updateWire(wire, { bends: [] })}>
          Straighten wire
        </button>
      )}
      <button onClick={remove}>
        <Trash2 />
        Disconnect
      </button>
    </>
  )
}
