import {
  adjustable,
  controls,
  CONTROLLER,
  enabled,
  isModule,
  isToggle,
  powered,
} from '@protoforge/core'
import {
  isKind,
  jacket,
  library,
  MAX_BENDS,
  terminals,
  type Kind,
  type Part,
  type Project,
  type XY,
} from '@protoforge/workspace'
import { Cable, Hand, Maximize, Minus, MousePointer2, Plus } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Art } from '../art/Art'
import { voltage } from '../panels/Measurements'
import type { Simulation } from '../simulation/useSimulation'
import { closestSegment, partBounds } from './geometry'
import { PinLayer } from './PinLayer'

/** Joystick setting with both axes centered. */
const STICK_CENTER = controls.joystick.initial
const RGB = ['R', 'G', 'B']
const SEGMENTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp']

type Props = {
  p: Project
  change: (p: Project, electrical?: boolean) => void
  select: (id: string) => void
  selected: string
  add: (k: Kind, xy: XY) => void
  /** Refits the view whenever this changes. */
  view: number
  center: { current: XY }
  wiring: boolean
  mode: (v: boolean) => void
  simulation: Simulation
}
type Drag = { start: XY; from: XY; part?: Part }
const pos = (q: XY) => q.x + ',' + q.y
export function Canvas({
  p,
  change,
  select,
  selected,
  add,
  view,
  center,
  wiring,
  mode,
  simulation,
}: Props) {
  const { leds, values, meters, angles, pressed, volts, adjust } = simulation
  const running = simulation.status === 'Running'
  const high = running ? simulation.high : []
  // Controls accept input during a live run and while it is paused.
  const push =
    !simulation.playing && (running || simulation.status === 'Paused')
      ? simulation.button
      : undefined
  const ref = useRef<SVGSVGElement>(null)
  const [size, resize] = useState({ w: 700, h: 600 })
  const [cam, camera] = useState({ x: 0, y: 0, z: 1 })
  const [hand, pan] = useState(false),
    [space, hold] = useState(false)
  const drag = useRef<Drag | null>(null)
  const [preview, move] = useState<Part | null>(null)
  const [start, begin] = useState(''),
    [bends, bend] = useState<XY[]>([]),
    [cursor, point] = useState({ x: 0, y: 0 })
  const [hover, hint] = useState('')
  const parts = useMemo(
    () => p.parts.map((v) => (v.id === preview?.id ? preview : v)),
    [p.parts, preview],
  )
  const pins = useMemo(() => terminals(parts), [parts])
  const { w, h } = size
  const { x, y, z } = cam
  center.current = { x, y }
  function cancel() {
    begin('')
    bend([])
    move(null)
    drag.current = null
    mode(false)
  }
  function fit() {
    const bounds = p.parts
      .flatMap(partBounds)
      .concat(p.wires.flatMap((v) => v.bends))
    if (!bounds.length) return camera({ x: 0, y: 0, z: 1 })
    const xs = bounds.map((q) => q.x),
      ys = bounds.map((q) => q.y)
    const left = Math.min(...xs),
      top = Math.min(...ys),
      right = Math.max(...xs),
      bottom = Math.max(...ys)
    camera({
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      z: Math.max(
        0.1,
        Math.min(1.6, (w - 88) / (right - left), (h - 156) / (bottom - top)),
      ),
    })
  }
  useLayoutEffect(() => {
    const el = ref.current!
    const obs = new ResizeObserver(() =>
      resize({ w: el.clientWidth, h: el.clientHeight }),
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  useLayoutEffect(() => {
    fit()
  }, [view, w, h])
  useEffect(() => {
    cancel()
    hint('')
  }, [p.parts, p.wires, view])
  useEffect(() => {
    if (!wiring) {
      begin('')
      bend([])
    } else pan(false)
  }, [wiring])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.matches('textarea,input,select')) return
      if (e.key === 'Escape') {
        cancel()
        pan(false)
        select('')
      }
      if (e.code === 'Space' && !(e.target as HTMLElement)?.matches('button')) {
        hold(e.type === 'keydown')
        e.preventDefault()
      }
    }
    const blur = () => hold(false)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', blur)
    }
  }, [])
  function world(e: { clientX: number; clientY: number }) {
    const rect = ref.current!.getBoundingClientRect()
    return {
      x: x + (e.clientX - rect.left - w / 2) / z,
      y: y + (e.clientY - rect.top - h / 2) / z,
    }
  }
  function zoom(f: number, q: XY = { x, y }) {
    const next = Math.max(0.1, Math.min(5, z * f))
    camera({
      x: q.x + ((x - q.x) * z) / next,
      y: q.y + ((y - q.y) * z) / next,
      z: next,
    })
  }
  function connect(id: string) {
    if (!start) {
      mode(true)
      begin(id)
      point(pins.get(id)!)
      return
    }
    if (
      start !== id &&
      !p.wires.some(
        (v) => (v.a === id && v.b === start) || (v.b === id && v.a === start),
      )
    ) {
      change({
        ...p,
        wires: [
          ...p.wires,
          { id: 'W' + crypto.randomUUID(), a: start, b: id, bends },
        ],
      })
    }
    cancel()
  }
  // Stable identity keeps PinLayer from redrawing with every simulation update.
  const latest = useRef(connect)
  latest.current = connect
  const pick = useCallback((id: string) => latest.current(id), [])
  const tuning = useRef<{
    id: string
    initial: number
    from: number
    min: number
    max: number
    last: number
  } | null>(null)
  const lead = useRef<string | null>(null)
  const reroute = useRef<{ id: string; index: number } | null>(null)
  const [waypoint, edit] = useState<XY | null>(null)
  function insertBend(id: string, q: XY) {
    const wire = p.wires.find((w) => w.id === id)
    if (!wire || wire.bends.length >= MAX_BENDS) return
    const path = [pins.get(wire.a)!, ...wire.bends, pins.get(wire.b)!]
    const bends = [...wire.bends]
    bends.splice(closestSegment(path, q), 0, q)
    change(
      { ...p, wires: p.wires.map((w) => (w === wire ? { ...w, bends } : w)) },
      false,
    )
  }
  const stick = useRef<Part | null>(null)
  const held = useRef<string | null>(null)
  function release() {
    if (held.current) push?.(held.current, false)
    reroute.current = null
    edit(null)
    if (stick.current && push) adjust(stick.current.id, STICK_CENTER)
    stick.current = null
    held.current = null
    tuning.current = null
    lead.current = null
  }
  function down(e: React.PointerEvent<SVGSVGElement>) {
    const target = e.target as Element
    const terminal = target.getAttribute('data-pin'),
      wire = target.getAttribute('data-wire')
    let part = parts.find(
      (v) => v.id === target.closest('[data-part]')?.getAttribute('data-part'),
    )
    if (!hand && !space && !e.button) {
      if (terminal) {
        if (!start) lead.current = terminal
        return connect(terminal)
      }
      if (start) {
        if (bends.length < MAX_BENDS) bend([...bends, world(e)])
        return
      }
      if (target.hasAttribute('data-bend')) {
        reroute.current = {
          id: selected,
          index: Number(target.getAttribute('data-bend')),
        }
        ref.current!.setPointerCapture(e.pointerId)
        return
      }
      if (wire) return select(wire)
      if (push && part?.kind === 'joystick' && target.closest('[data-stick]')) {
        stick.current = part
        select(part.id)
        ref.current!.setPointerCapture(e.pointerId)
        return
      }
      if (part && target.closest('[data-reset]') && push) {
        simulation.restart(p)
        return
      }
      if (
        part &&
        adjustable(part.kind) &&
        push &&
        target.closest('[data-adjust]')
      ) {
        select(part.id)
        const v = values[part.id] ?? part.value!
        if (isToggle(part.kind)) {
          adjust(part.id, 1 - v)
          return
        }
        const { min, max } = controls[part.kind]
        tuning.current = {
          id: part.id,
          initial: v,
          from: e.clientY,
          min,
          max,
          last: v,
        }
        ref.current!.setPointerCapture(e.pointerId)
        return
      }
      if (part?.kind === 'button' && push) {
        held.current = part.id
        ref.current!.setPointerCapture(e.pointerId)
        push(part.id, true)
        return
      }
      select(part?.id || '')
    } else part = undefined
    drag.current = {
      start: { x: e.clientX, y: e.clientY },
      from: part || cam,
      part,
    }
    ref.current!.setPointerCapture(e.pointerId)
  }
  const pitch = 20 * z * (z < 0.45 ? 4 : z > 2 ? 0.5 : 1)
  function pinLabel(id: string) {
    const [part, pin] = id.split('.')
    const i = parts.findIndex((p) => p.id === part)
    if (i < 0) return ''
    const item = parts[i]
    return (
      library[item.kind].name +
      ' #' +
      (i + 1) +
      ' · ' +
      pin +
      (volts[id] !== undefined ? ' · ' + voltage(volts[id]) : '')
    )
  }
  const label =
    (hover ? pinLabel(hover) : '') ||
    (start
      ? pinLabel(start) + ' → click a pin or add a bend · Esc cancels'
      : wiring
        ? 'Choose a start pin'
        : '')
  return (
    <div
      className="plane"
      style={{
        backgroundSize: pitch + 'px ' + pitch + 'px',
        backgroundPosition:
          w / 2 -
          x * z -
          pitch / 2 +
          'px ' +
          (h / 2 - y * z - pitch / 2) +
          'px',
      }}
    >
      <svg
        ref={ref}
        className="surface"
        aria-label="Circuit canvas"
        style={{
          cursor: hand || space ? 'grab' : wiring ? 'crosshair' : 'default',
        }}
        onWheel={(e) => zoom(Math.exp(-e.deltaY * 0.0015), world(e))}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const k = e.dataTransfer.getData('text/plain')
          if (isKind(k)) add(k, world(e))
        }}
        onDoubleClick={(e) => {
          const id = (e.target as Element).getAttribute('data-wire')
          if (id && !hand && !space && !wiring) insertBend(id, world(e))
        }}
        onPointerDown={down}
        onLostPointerCapture={release}
        onPointerCancel={() => {
          release()
          cancel()
        }}
        onPointerUp={(e) => {
          const route = reroute.current
          if (route && waypoint)
            change(
              {
                ...p,
                wires: p.wires.map((w) =>
                  w.id !== route.id
                    ? w
                    : {
                        ...w,
                        bends: w.bends.map((q, i) =>
                          i === route.index ? waypoint : q,
                        ),
                      },
                ),
              },
              false,
            )
          const end = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.getAttribute('data-pin')
          if (start && lead.current && end && lead.current !== end) connect(end)
          release()
          if (preview && drag.current?.part)
            change(
              {
                ...p,
                parts: p.parts.map((v) => (v.id === preview.id ? preview : v)),
              },
              false,
            )
          drag.current = null
          move(null)
        }}
        onPointerMove={(e) => {
          if (stick.current) {
            const v = stick.current,
              q = world(e)
            const x = q.x - v.x,
              y = q.y - v.y
            const [dx, dy] = [
              [x, y],
              [y, -x],
              [-x, -y],
              [-y, x],
            ][v.r]
            const axis = (d: number) =>
              Math.max(0, Math.min(100, Math.round(50 + d / 0.47)))
            adjust(v.id, axis(dx) + 101 * axis(-dy - 14))
            return
          }
          if (reroute.current) {
            edit(world(e))
            return
          }
          const t = tuning.current
          if (t) {
            const value = Math.min(
              t.max,
              Math.max(
                t.min,
                Math.round(
                  t.initial +
                    ((t.from - e.clientY) * (t.max - t.min)) /
                      (e.shiftKey ? 1000 : 140),
                ),
              ),
            )
            if (value !== t.last) {
              adjust(t.id, value)
              t.last = value
            }
            return
          }
          if (start) point(world(e))
          const d = drag.current
          if (!d) return
          const dx = (e.clientX - d.start.x) / z,
            dy = (e.clientY - d.start.y) / z
          if (d.part)
            move({
              ...d.part,
              x: Math.round(d.from.x + dx),
              y: Math.round(d.from.y + dy),
            })
          else camera({ x: d.from.x - dx, y: d.from.y - dy, z })
        }}
      >
        <g
          transform={`translate(${w / 2} ${h / 2}) scale(${z}) translate(${-x} ${-y})`}
        >
          {parts.map((v) => {
            const def = library[v.kind]
            const height = v.r % 2 ? def.w : def.h
            return (
              <g
                key={v.id}
                data-part={v.id}
                data-current={v.kind === 'led' ? leds[v.id] : undefined}
                data-channels={
                  v.kind === 'rgb'
                    ? RGB.map((c) =>
                        (leds[v.id + '.' + c] ?? 0).toFixed(3),
                      ).join(' ')
                    : undefined
                }
                data-lit={v.kind === 'led' ? leds[v.id] >= 1 : undefined}
                data-held={pressed.includes(v.id)}
                transform={`translate(${v.x} ${v.y})`}
                style={{
                  cursor:
                    hand || space
                      ? 'grab'
                      : v.kind === 'button' && push
                        ? 'pointer'
                        : 'move',
                }}
              >
                <g transform={'rotate(' + 90 * v.r + ')'}>
                  <rect
                    x={-def.w / 2 - 6}
                    y={-def.h / 2 - 6}
                    width={def.w + 12}
                    height={def.h + 12}
                    rx={12}
                    fill="transparent"
                    stroke={selected === v.id ? '#7962eb' : 'none'}
                    strokeDasharray="5 3"
                    strokeWidth="2"
                  />
                  <g className="art">
                    <Art
                      kind={v.kind}
                      ohms={v.ohms}
                      value={values[v.id] ?? v.value}
                      volts={meters[v.id]}
                      angle={angles[v.id]}
                      segments={
                        v.kind === 'seven'
                          ? SEGMENTS.map((k) => leds[v.id + '.' + k] ?? 0)
                          : undefined
                      }
                      rgb={
                        v.kind === 'rgb'
                          ? RGB.map((c) => leds[v.id + '.' + c] ?? 0)
                          : undefined
                      }
                      current={leds[v.id] ?? 0}
                      active={enabled(volts, v.id)}
                      power={
                        isModule(v.kind)
                          ? powered(volts, v.id)
                          : volts[CONTROLLER + '.5V'] === 5
                      }
                      d13={(volts[CONTROLLER + '.D13'] ?? 0) >= 3}
                      held={pressed.includes(v.id)}
                    />
                  </g>
                </g>
                <text
                  textAnchor="middle"
                  x={def.label?.x ?? 0}
                  y={
                    def.label?.above
                      ? -height / 2 - 10
                      : height / 2 +
                        (v.kind === 'resistor' && v.r % 2 === 0 ? 15 : 25)
                  }
                  className="tag"
                >
                  {v.kind === 'resistor'
                    ? v.ohms + ' Ω'
                    : def.label?.hidden
                      ? ''
                      : def.name}
                </text>
              </g>
            )
          })}
          {p.wires.map((v, i) => {
            const route = v.bends.map((q, i) =>
              reroute.current?.id === v.id &&
              reroute.current.index === i &&
              waypoint
                ? waypoint
                : q,
            )
            const pts = [pins.get(v.a)!, ...route, pins.get(v.b)!]
              .map(pos)
              .join(' ')
            return (
              <g
                key={v.id}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <polyline
                  points={pts}
                  stroke={v.id === selected ? '#b6a5ff' : 'var(--halo)'}
                  strokeWidth={v.id === selected ? 10 : 6}
                />
                <polyline
                  points={pts}
                  stroke={
                    v.color ??
                    ([v.a, v.b].some((t) => t.endsWith('.GND'))
                      ? '#485870'
                      : [v.a, v.b].some((t) => t.endsWith('.5V'))
                        ? '#d73242'
                        : jacket[i % 3])
                  }
                  strokeWidth="4.5"
                />
                <polyline
                  points={pts}
                  stroke="white"
                  strokeWidth="1.3"
                  opacity=".28"
                  transform="translate(0 -1)"
                />
                {(high.includes(v.a) || high.includes(v.b)) && (
                  <polyline
                    className="current"
                    points={pts}
                    stroke="white"
                    strokeWidth="2"
                    strokeDasharray="3 18"
                  />
                )}
                <polyline
                  data-wire={v.id}
                  points={pts}
                  stroke="transparent"
                  strokeWidth={13 / z}
                  style={{ cursor: 'pointer' }}
                />
                {v.id === selected &&
                  route.map((q, i) => (
                    <circle
                      key={i}
                      data-bend={i}
                      cx={q.x}
                      cy={q.y}
                      r={5 / z}
                      fill="white"
                      stroke="#6946ce"
                      strokeWidth={2 / z}
                      style={{ cursor: 'move' }}
                    />
                  ))}
              </g>
            )
          })}
          {start && pins.has(start) && (
            <polyline
              points={[pins.get(start)!, ...bends, cursor].map(pos).join(' ')}
              stroke="#714bdf"
              fill="none"
              strokeWidth="3"
              strokeDasharray="6 4"
              pointerEvents="none"
            />
          )}
          <PinLayer
            parts={parts}
            pins={pins}
            wires={p.wires}
            zoom={z}
            hover={hover}
            start={start}
            onHover={hint}
            onPick={pick}
          />
        </g>
      </svg>
      {!parts.length && <div className="empty">Drag a part here to start</div>}
      {label && <div className="hint">{label}</div>}
      <div className="tools float">
        <button
          title="Select"
          className={!hand && !wiring ? 'chosen' : ''}
          onClick={() => {
            cancel()
            pan(false)
          }}
        >
          <MousePointer2 />
        </button>
        <button
          title="Pan (Space)"
          className={hand ? 'chosen' : ''}
          onClick={() => {
            cancel()
            pan(true)
          }}
        >
          <Hand />
        </button>
        <button
          title="Jumper wire"
          className={wiring ? 'chosen' : ''}
          onClick={() => {
            pan(false)
            mode(true)
          }}
        >
          <Cable />
        </button>
        <i />
        <button title="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button title="Actual size" onClick={() => zoom(1 / z)}>
          {Math.round(z * 100)}%
        </button>
        <button title="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button title="Fit circuit" onClick={fit}>
          <Maximize />
        </button>
      </div>
    </div>
  )
}
