import { library } from '@protoforge/workspace'
import type { ArtProps } from './types'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

export function LedArt({ current = 0 }: ArtProps) {
  const level = Math.sqrt(Math.min(1, current / 16))
  return (
    <>
      <path d="M-16 51V-3M16 51V-3" stroke="#85929f" strokeWidth="6" />
      <ellipse cx="0" cy="12" rx="33" ry="9" fill="#951d35" />
      <path
        d="M-28 9V-24a28 28 0 0 1 56 0V9Q0 23 -28 9"
        fill={`rgb(${187 + level * 68},${15 + level * 92},${44 + level * 24})`}
        stroke="#ba253d"
        strokeWidth="2"
        style={{
          filter:
            'drop-shadow(0 0 ' +
            level * 22 +
            'px rgba(255,55,26,' +
            level +
            '))',
        }}
      />
      <path
        d="M-16 9V-13H-7M16 9V-26H6L-1 -13H10"
        fill="none"
        stroke="#61152e"
        strokeWidth="5"
        opacity=".42"
      />
      <circle cy="-14" r="15" fill="#fffbc2" opacity={level} />
      <path d="M-28 9V-24a28 28 0 0 1 56 0V9Q0 23 -28 9" fill="url(#glass)" />
      <g fontSize="10" fontWeight="700" fill="var(--label)">
        <text x="-30" y="36">
          A
        </text>
        <text x="22" y="36">
          K
        </text>
      </g>
      <ellipse cy="6" rx="33" ry="8" fill="#ff5262" opacity=".72" />
      <path
        d="M-17 -10V-25Q-17 -37 -6 -40"
        stroke="#ffb3b8"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
    </>
  )
}

export function ResistorArt({ ohms = 330 }: ArtProps) {
  const bands = [
    '#242331',
    '#83432d',
    '#de4234',
    '#ed8d26',
    '#f9da45',
    '#55984b',
    '#3666ba',
    '#7c40aa',
    '#9e9999',
    '#fff',
  ]
  const power = Math.floor(Math.log10(ohms)) - 1,
    digits = Math.round(ohms / 10 ** power)
  return (
    <>
      <path d="M-70 0H70" stroke="#8293a4" strokeWidth="6" />
      <rect x="-46" y="-16" width="92" height="34" rx="14" fill="#b98851" />
      <rect
        x="-46"
        y="-18"
        width="92"
        height="31"
        rx="14"
        fill="url(#enamel)"
      />
      {power >= -2 &&
        power < 10 &&
        digits < 100 &&
        digits * 10 ** power === ohms &&
        [
          bands[Math.floor(digits / 10)],
          bands[digits % 10],
          power === -2 ? '#aeb8be' : power === -1 ? '#cf9f38' : bands[power],
          '#cf9f38',
        ].map((c, i) => (
          <rect
            key={i}
            x={[-30, -15, 0, 24][i]}
            y="-18"
            width="7"
            height="33"
            fill={c}
          />
        ))}
      <rect
        x="-37"
        y="-12"
        width="74"
        height="5"
        rx="3"
        fill="#fff"
        opacity=".35"
      />
    </>
  )
}

export function ButtonArt({ held }: ArtProps) {
  return (
    <>
      <path d="M-44 -24H44M-44 24H44" stroke="#8392a3" strokeWidth="9" />
      <rect x="-35" y="-32" width="70" height="72" rx="8" fill="#243246" />
      <rect x="-35" y="-37" width="70" height="68" rx="8" fill="url(#steel)" />
      {[-27, 27].flatMap((x) =>
        [-28, 22].map((y) => (
          <circle
            key={x + ':' + y}
            cx={x}
            cy={y}
            r="4"
            fill="#37434e"
            stroke="#d4dde3"
          />
        )),
      )}
      <circle cy="-1" r="24" fill="#101721" />
      <g transform={'translate(0 ' + (held ? 6 : 0) + ')'}>
        <circle
          cy="-8"
          r="22"
          fill="url(#dial)"
          stroke="#121d2c"
          strokeWidth="2"
        />
        <circle cy="-8" r="17" fill="none" stroke="#909cad" opacity=".4" />
      </g>
    </>
  )
}

export function BreadboardArt() {
  return (
    <>
      <rect x="-128" y="-95" width="256" height="196" rx="9" fill="#b4baca" />
      <rect
        x="-128"
        y="-100"
        width="256"
        height="194"
        rx="9"
        fill="url(#case)"
        stroke="#c5ccd9"
      />
      <path d="M-124 0H124" stroke="url(#nickel)" strokeWidth="11" />
      <rect x="-124" y="-6" width="248" height="12" rx="3" fill="#d6dce4" />
      <path d="M-124 -6H124" stroke="#949eb1" strokeWidth="2" />
      <g textAnchor="middle" fontFamily="monospace" fontSize="8" fill="#465265">
        {range(14).map((i) => (
          <text key={i} x={(i - 6.5) * 17} y={3}>
            {i + 1}
          </text>
        ))}
        {range(10).map((i) => (
          <text key={i} x="-121" y={library.breadboard.pins[i].y + 3}>
            {'ABCDEFGHIJ'[i]}
          </text>
        ))}
      </g>
    </>
  )
}
