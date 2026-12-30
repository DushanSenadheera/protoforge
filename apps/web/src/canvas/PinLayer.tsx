import type { Part, Wire, XY } from '@protoforge/workspace'
import { memo } from 'react'

type Props = {
  parts: Part[]
  pins: Map<string, XY>
  wires: Wire[]
  zoom: number
  hover: string
  start: string
  onHover: (id: string) => void
  onPick: (id: string) => void
}
/** Identifies the connected five-hole group of a breadboard terminal. */
const strip = (id: string) => {
  const [part, hole] = id.split('.')
  return part + ':' + (hole[0] < 'F' ? 'A' : 'F') + hole.slice(1)
}

/**
 * Terminals of all parts. A breadboard alone has 140, so this layer skips
 * simulation updates.
 */
export const PinLayer = memo(function PinLayer({
  parts,
  pins,
  wires,
  zoom,
  hover,
  start,
  onHover,
  onPick,
}: Props) {
  const wired = new Set(wires.flatMap((w) => [w.a, w.b]))
  const boards = new Set(
    parts.filter((v) => v.kind === 'breadboard').map((v) => v.id),
  )
  const highlighted = boards.has(hover.split('.')[0]) ? strip(hover) : ''
  return (
    <>
      {[...pins].map(([id, q]) => (
        <g key={id} transform={'translate(' + q.x + ',' + q.y + ')'}>
          {highlighted && strip(id) === highlighted && (
            <rect x="-7" y="-8" width="14" height="16" fill="#33d5a9" />
          )}
          {boards.has(id.split('.')[0]) && (
            <rect
              x="-6"
              y="-6"
              width="12"
              height="12"
              rx="1"
              fill="url(#nickel)"
              stroke="#9aa6b4"
              strokeWidth=".6"
            />
          )}
          {wired.has(id) && (
            <circle
              r="7.1"
              fill="url(#brass)"
              stroke="#24344b"
              strokeWidth=".8"
            />
          )}
          <circle
            r="5"
            fill={start === id || hover === id ? '#ffa32b' : '#26354d'}
            stroke="#fff"
            strokeWidth="1.6"
          />
          <circle
            role="button"
            aria-label={id}
            tabIndex={0}
            data-pin={id}
            fill="transparent"
            r={Math.min(8, Math.max(6, 10 / zoom))}
            style={{ cursor: 'crosshair' }}
            onFocus={() => onHover(id)}
            onBlur={() => onHover('')}
            onPointerEnter={() => onHover(id)}
            onPointerLeave={() => onHover('')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onPick(id)
            }}
          />
        </g>
      ))}
    </>
  )
})
