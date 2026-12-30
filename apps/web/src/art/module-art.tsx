import { sensor, sensors, type Module } from '@protoforge/core'
import type { ArtProps } from './types'

const colors: Record<Module, string> = {
  temperature: '#a33c4f',
  humidity: '#126794',
  pir: '#23744c',
  soil: '#295844',
  water: '#145c89',
  rain: '#234875',
  ambient: '#635293',
  ranger: '#145ca0',
  buzzer: '#273752',
  lamp: '#76542f',
}

export function ModuleArt({
  kind,
  value,
  power,
  active,
}: ArtProps & { kind: Module }) {
  const control = sensor(kind) ? sensors[kind] : null
  const n = value ?? control?.initial ?? 0
  const pins =
    kind === 'ranger'
      ? ['VCC', 'TRIG', 'ECHO', 'GND']
      : ['VCC', control ? 'OUT' : 'IN', 'GND']
  const wide = pins.length === 4
  const label = (v: string, x: number, y: number, size = 10) => (
    <text
      x={x}
      y={y}
      fill="white"
      fontWeight="bold"
      textAnchor="middle"
      fontFamily="monospace"
      fontSize={size}
    >
      {v}
    </text>
  )
  const lit = kind === 'pir' ? power && n === 1 : active
  return (
    <>
      <rect
        x={wide ? -86 : -60}
        y="-55"
        width={wide ? 172 : 120}
        height="102"
        rx="8"
        fill="#20334a"
      />
      <rect
        x={wide ? -86 : -60}
        y="-60"
        width={wide ? 172 : 120}
        height="102"
        rx="8"
        fill={colors[kind]}
      />
      {[-1, 1].map((i) => (
        <circle
          key={i}
          cx={i * (wide ? 77 : 50)}
          cy="-50"
          r="4"
          fill="#253541"
          stroke="#ead7a3"
          strokeWidth="2"
        />
      ))}
      {pins.map((pin, i) => {
        const x = (i - (pins.length - 1) / 2) * 40
        return (
          <g key={pin}>
            <path d={'M' + x + ' 42V61'} stroke="#d5ac63" strokeWidth="5" />
            {label(pin, x, 36, 9)}
          </g>
        )
      })}
      <circle
        cx={wide ? -75 : -51}
        cy="17"
        r="4"
        fill={power ? '#89ff7b' : '#152c38'}
      />
      <g
        data-adjust={control ? kind : undefined}
        style={{
          cursor: control ? (kind === 'pir' ? 'pointer' : 'ns-resize') : 'move',
        }}
      >
        <rect
          x={wide ? -70 : -44}
          y="-56"
          width={wide ? 140 : 88}
          height="81"
          fill="transparent"
        />
        {kind === 'ranger' &&
          [-36, 36].map((x) => (
            <g key={x}>
              <circle cx={x} cy="-22" r="31" fill="url(#steel)" />
              <circle cx={x} cy="-22" r="25" fill="#17283a" />
              {[7, 13, 19].map((r) => (
                <circle
                  key={r}
                  cx={x}
                  cy="-22"
                  r={r}
                  fill="none"
                  stroke="#546575"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
        {kind === 'pir' && (
          <>
            <circle
              cy="-22"
              r="32"
              fill="url(#case)"
              stroke="#bbc5d6"
              strokeWidth="2"
            />
            {[12, 22, 30].map((r) => (
              <circle
                key={r}
                cy="-22"
                r={r}
                stroke="#aebbc9"
                strokeDasharray="6 2"
                fill="none"
              />
            ))}
            <circle cy="-22" r="31" fill="url(#glass)" />
          </>
        )}
        {kind === 'buzzer' && (
          <>
            <circle
              cy="-22"
              r="32"
              fill="url(#carbon)"
              stroke="#0f1722"
              strokeWidth="2"
            />
            <circle cy="-22" r="9" fill="#070b13" />
            {label('+', 17, -29, 15)}
            {lit &&
              [39, 45].map((r) => (
                <path
                  key={r}
                  d={`M${-r} -37q-9 15 0 30M${r} -37q9 15 0 30`}
                  stroke="#ffd460"
                  strokeWidth="3"
                  fill="none"
                />
              ))}
          </>
        )}
        {kind === 'lamp' && (
          <>
            <circle cy="-22" r="31" fill="url(#steel)" />
            <circle
              cy="-22"
              r="25"
              fill={lit ? '#ffec77' : '#d0d0bd'}
              style={lit ? { filter: 'drop-shadow(0 0 16px #ffe448)' } : {}}
            />
            <circle cy="-22" r="23" fill="url(#glass)" />
          </>
        )}
        {kind === 'soil' &&
          [-18, 18].map((x) => (
            <g key={x}>
              <path d={`M${x - 10} 6v-46l10 -12 10 12V6Z`} fill="url(#brass)" />
              <path
                d={`M${x} 2v${-n * 0.4}`}
                stroke="#236074"
                strokeWidth="8"
              />
            </g>
          ))}
        {kind === 'rain' &&
          Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={'M-38 ' + (-46 + i * 6) + 'h76'}
              stroke={i < n * 0.09 ? '#66d7ff' : '#e8c48c'}
              strokeWidth="3"
            />
          ))}
        {kind === 'water' && (
          <>
            <rect
              x="-28"
              y="-50"
              width="56"
              height="56"
              fill="#203451"
              stroke="#8fcce5"
              strokeWidth="2"
            />
            <rect
              x="-26"
              y={4 - n * 0.52}
              width="52"
              height={n * 0.52}
              fill="#39bbee"
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x="-26"
                y={-44 + i * 10}
                width="14"
                height="2"
                fill="#dceefe"
              />
            ))}
          </>
        )}
        {kind === 'ambient' && (
          <>
            <circle
              cy="-23"
              r="29"
              fill={'hsl(43 98% ' + (30 + n * 0.5) + '%)'}
            />
            <path
              d="M-18 -8v-30h9v30h9v-30h9v30h9v-30"
              fill="none"
              stroke="#ad5427"
              strokeWidth="4"
            />
          </>
        )}
        {kind === 'humidity' && (
          <>
            <rect
              x="-30"
              y="-52"
              width="60"
              height="59"
              rx="6"
              fill="#5eceee"
            />
            {Array.from({ length: 20 }, (_, i) => (
              <rect
                key={i}
                x={-22 + (i % 4) * 12}
                y={-45 + Math.floor(i / 4) * 10}
                width="8"
                height="6"
                fill="#1c5b80"
              />
            ))}
          </>
        )}
        {kind === 'temperature' && (
          <>
            <path
              d="M0 -46V-6"
              stroke="#e8eef6"
              strokeWidth="17"
              strokeLinecap="round"
            />
            <path
              d={'M0 -6V' + (-6 - (n + 20) / 3)}
              stroke="#ff6151"
              strokeWidth="8"
            />
            <circle
              cy="-7"
              r="11"
              fill="#ff6151"
              stroke="white"
              strokeWidth="3"
            />
          </>
        )}
        {label(
          kind === 'pir'
            ? n
              ? 'MOTION'
              : 'STILL'
            : control
              ? n + ' ' + control.unit
              : lit
                ? 'ON'
                : 'OFF',
          0,
          20,
          11,
        )}
      </g>
    </>
  )
}
