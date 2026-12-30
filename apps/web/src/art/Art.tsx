import { isModule } from '@protoforge/core'
import { library, type Kind } from '@protoforge/workspace'
import { memo, type ReactNode } from 'react'
import { BreadboardArt, ButtonArt, LedArt, ResistorArt } from './basic-art'
import { CompactBoardArt, UnoBoardArt } from './board-art'
import { DeviceArt } from './device-art'
import { ElectromechanicalArt } from './electromechanical-art'
import { ModuleArt } from './module-art'
import type { ArtProps } from './types'

type Artwork = (props: ArtProps) => ReactNode
const Module: Artwork = ({ kind, ...props }) =>
  isModule(kind) ? <ModuleArt kind={kind} {...props} /> : null

/** Drawing for each part. The compiler rejects kinds without an entry. */
const artwork: Record<Kind, Artwork> = {
  uno: UnoBoardArt,
  unomini: UnoBoardArt,
  unowifi: UnoBoardArt,
  nano: CompactBoardArt,
  esp8266: CompactBoardArt,
  esp32: CompactBoardArt,
  esp32c3: CompactBoardArt,
  led: LedArt,
  resistor: ResistorArt,
  button: ButtonArt,
  breadboard: BreadboardArt,
  pot: DeviceArt,
  ldr: DeviceArt,
  ntc: DeviceArt,
  slide: DeviceArt,
  rgb: DeviceArt,
  diode: DeviceArt,
  meter: DeviceArt,
  ground: DeviceArt,
  supply: DeviceArt,
  servo: ElectromechanicalArt,
  motor: ElectromechanicalArt,
  relay: ElectromechanicalArt,
  seven: ElectromechanicalArt,
  joystick: ElectromechanicalArt,
  force: ElectromechanicalArt,
  tilt: ElectromechanicalArt,
  reed: ElectromechanicalArt,
  probe: ElectromechanicalArt,
  ammeter: ElectromechanicalArt,
  temperature: Module,
  humidity: Module,
  soil: Module,
  rain: Module,
  water: Module,
  ambient: Module,
  pir: Module,
  ranger: Module,
  lamp: Module,
  buzzer: Module,
}

const same = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((v, i) => v === b[i])
    : a === b

/** Redraws only when a displayed value changes, not on every batch. */
export const Art = memo(
  function Art(props: ArtProps) {
    const Drawing = artwork[props.kind]
    return <Drawing {...props} />
  },
  (a, b) =>
    (Object.keys({ ...a, ...b }) as (keyof ArtProps)[]).every((key) =>
      same(a[key], b[key]),
    ),
)

/** Static catalog picture. */
export const Image = memo(function Image({ kind }: { kind: Kind }) {
  const { w, h, pins } = library[kind]
  return (
    <svg
      aria-hidden="true"
      width="86"
      height="64"
      viewBox={[-w * 0.69, -h * 0.75, w * 1.38, h * 1.5].join(' ')}
    >
      <g transform="rotate(-15) skewX(9) scale(.96 .88)">
        <Art kind={kind} />
        {pins.map((p) => (
          <circle
            key={p.name}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#28354a"
            stroke="#a9b7c8"
          />
        ))}
      </g>
    </svg>
  )
})
