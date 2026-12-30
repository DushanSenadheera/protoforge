import { isESP } from '@protoforge/core'
import { library, type Kind } from '@protoforge/workspace'
import type { ArtProps } from './types'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const chipNames: Partial<Record<Kind, string>> = {
  nano: 'NANO',
  esp32: 'ESP32',
  esp8266: 'ESP8266',
  esp32c3: 'ESP32-C3',
}

/** Uno form factor. */
export function UnoBoardArt({ power, d13, kind }: ArtProps) {
  return (
    <>
      <rect x="-133" y="-94" width="282" height="200" rx="12" fill="#123e53" />
      <rect
        x="-133"
        y="-101"
        width="282"
        height="200"
        rx="11"
        fill={kind === 'unomini' ? '#232b3b' : 'url(#pcb)'}
        stroke="#086c81"
        strokeWidth="2"
      />
      <path
        d="M-120 -45H-42L-20 -67H96 M-118 30H-90L-58 62H113 M-108 43H-94L-66 71H28 M-86 -70H-66L-31 -35H104 M-112 12H-52L-30 -10H96"
        fill="none"
        stroke="#60c7c7"
        strokeWidth="2"
        opacity=".45"
      />
      {[-115, 133].flatMap((x) =>
        [-65, 64].map((y) => (
          <circle
            key={x + ':' + y}
            cx={x}
            cy={y}
            r="5"
            stroke="#cadedd"
            strokeWidth="3"
            fill="#29465a"
          />
        )),
      )}
      <g stroke="#b8eeef" opacity=".26" fill="none" strokeWidth=".8">
        {range(12).map((i) => (
          <path
            key={i}
            d={`M${-77 + i * 16} -76v${8 + (i % 3) * 4}l15 15v8M${-14 + i * 10} 61v5l8 9`}
          />
        ))}
      </g>
      <g fill="url(#header)">
        <rect x="-91" y="-96" width="101" height="19" rx="3" />
        <rect x="12" y="-96" width="128" height="19" rx="3" />
        <rect x="-57" y="77" width="52" height="19" rx="3" />
        <rect x="42" y="77" width="98" height="19" rx="3" />
        <rect x="-149" y="42" width="50" height="38" rx="4" />
        <rect x="-150" y="44" width="17" height="34" rx="3" fill="#30435b" />
        <rect x="-150" y="-53" width="55" height="46" rx="3" fill="#8195a6" />
        <rect
          x="-150"
          y="-57"
          width="55"
          height="43"
          rx="3"
          fill="url(#steel)"
        />
        <path d="M-145 -52h45v6h-45z" fill="white" />
        <path d="M-135 -38h10v7h-10zm20 0h10v7h-10z" fill="#607185" />
        {range(14).map((i) => (
          <rect
            key={i}
            x={-15 + i * 9}
            y="13"
            width="4"
            height="48"
            rx="1"
            fill="#bbd4d5"
          />
        ))}
        <rect x="-22" y="17" width="135" height="40" rx="4" />
        <rect
          x="-22"
          y="16"
          width="135"
          height="35"
          rx="4"
          fill="url(#carbon)"
        />
        <circle cx="-14" cy="24" r="3" fill="#768290" />
        {[-80, -52].map((x) => (
          <g key={x}>
            <circle cx={x} cy="42" r="12" />
            <circle
              cx={x}
              cy="38"
              r="11"
              fill="url(#nickel)"
              stroke="#7c98ab"
              strokeWidth="2"
            />
          </g>
        ))}
        <rect
          x="-81"
          y="-18"
          width="30"
          height="30"
          rx="3"
          transform="rotate(45 -66 -3)"
        />
        <rect x="-119" y="-93" width="20" height="20" fill="#d4e2e1" />
        <g data-reset="uno" style={{ cursor: 'pointer' }}>
          <title>Reset board and restart firmware</title>
          <rect
            x="-118"
            y="-93"
            width="20"
            height="20"
            rx="2"
            fill="url(#steel)"
          />
          <circle cx="-108" cy="-83" r="7.5" fill="#75132a" />
          <circle cx="-108" cy="-84" r="6" fill="url(#lens)" />
        </g>
        {range(6).map((i) => (
          <g
            key={i}
            transform={`translate(${106 + (i % 3) * 9} ${-15 + Math.floor(i / 3) * 10})`}
          >
            <rect x="-4" y="-4" width="9" height="10" fill="#1d2733" />
            <rect x="-2" y="-3" width="4" height="6" fill="url(#brass)" />
          </g>
        ))}
        <rect
          x="-88"
          y="-54"
          width="36"
          height="13"
          rx="6"
          fill="url(#steel)"
        />
        <text x="-70" y="-45" fill="#51596b" fontSize="7" textAnchor="middle">
          16.000
        </text>
        {range(6).map((i) => (
          <g key={i} transform={'translate(' + (-42 + i * 16) + ' 3)'}>
            <rect width="11" height="5" fill="#bbd5d7" />
            <rect x="2" width="7" height="5" fill="#32434d" />
          </g>
        ))}
        {range(4).map((i) => (
          <path
            key={i}
            d={`M-80 ${-9 + i * 4}h-6M-53 ${-9 + i * 4}h6`}
            stroke="#d2d8de"
            strokeWidth="2"
          />
        ))}
        <rect x="-144" y="49" width="7" height="24" rx="3" fill="#131b24" />
        <path d="M-147 -22h47M-147 -26h47" stroke="#758395" strokeWidth=".7" />
      </g>
      <g fill="#f0ffff" fontFamily="monospace" fontSize="9" textAnchor="middle">
        {library.uno.pins.map((q) => (
          <text key={q.name} x={q.x} y={q.y < 0 ? -66 : 73}>
            {['D3', 'D5', 'D6', 'D9', 'D10', 'D11'].includes(q.name) ? '~' : ''}
            {q.name.replace(/^D/, '')}
          </text>
        ))}
        <text x="43" y="37" fontSize="9" fill="#a7baca">
          ATMEGA328P
        </text>
        <text x="76" y="-21" fontSize="19" fontWeight="800">
          {kind === 'unomini' ? 'MINI' : kind === 'unowifi' ? 'WiFi' : 'UNO R3'}
        </text>
        <text x="76" y="-8" fontSize="8">
          16 MHz
        </text>
        <text x="17" y="-16" fontSize="45" fontWeight="bold">
          ∞
        </text>
      </g>
      {['ON', 'L'].map((label, i) => {
        const lit = i ? d13 : power
        const color = i ? '#ffc535' : '#a9ff67'
        return (
          <g key={label} transform={'translate(' + (-33 + i * 32) + ' -48)'}>
            <text fontSize="7" x="-12" y="2" textAnchor="middle" fill="#edffff">
              {label}
            </text>
            <rect
              x="-5"
              y="-3"
              width="11"
              height="6"
              rx="1"
              fill="url(#steel)"
            />
            <rect
              data-indicator={label}
              data-on={lit}
              x="-3"
              y="-3"
              width="7"
              height="6"
              rx="1"
              fill={lit ? color : '#43504c'}
              style={
                lit ? { filter: 'drop-shadow(0 0 4px ' + color + ')' } : {}
              }
            />
          </g>
        )
      })}
      <text x="-91" y="-61" fontSize="6" textAnchor="middle" fill="white">
        RESET
      </text>
      <text x="-67" y="66" fontSize="7" textAnchor="middle" fill="white">
        POWER
      </text>
    </>
  )
}
/** Dual-row boards. The layout follows the pins in the part catalog. */
export function CompactBoardArt({ kind, power, d13 }: ArtProps) {
  const { w, pins } = library[kind],
    esp = isESP(kind)
  return (
    <g>
      <rect
        x={-w / 2}
        y="-71"
        width={w}
        height="144"
        rx="9"
        fill={esp ? '#202d3c' : '#13578a'}
        stroke="#142232"
        strokeWidth="2"
      />
      {[-60, 60].map((y) => (
        <rect
          key={y}
          x={-w / 2 + 6}
          y={y - 7}
          width={w - 12}
          height="14"
          fill="#101621"
          rx="3"
        />
      ))}
      {pins.map((q) => (
        <text
          key={q.name}
          x={q.x}
          y={q.y < 0 ? -42 : 48}
          fontSize="8"
          fill="#e1ecfa"
          textAnchor="middle"
        >
          {q.name.replace('IO', '')}
        </text>
      ))}
      <rect
        x={-w / 2 - 3}
        y="-17"
        width="34"
        height="34"
        fill="url(#steel)"
        rx="3"
      />
      <rect x={-w / 2} y="-10" width="6" height="20" fill="#455564" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <path
            d={
              'M-32 ' + (i * 5 - 18) + 'h-12l-13 ' + (i < 4 ? -12 : 12) + 'h-15'
            }
            stroke="#86949a"
            fill="none"
            opacity=".55"
          />
          <rect x="-78" y={i * 5 - 19} width="8" height="3" fill="#cbd1c5" />
        </g>
      ))}
      <rect
        x="-33"
        y="-31"
        rx="3"
        width="66"
        height="62"
        fill={esp ? 'url(#steel)' : '#172434'}
      />
      <text
        y="-2"
        textAnchor="middle"
        fontSize="11"
        fontWeight="bold"
        fill={esp ? '#243145' : 'white'}
      >
        {chipNames[kind]}
      </text>
      <text
        y="12"
        textAnchor="middle"
        fontSize="8"
        fill={esp ? '#384967' : 'white'}
      >
        {esp ? '3V3' : '328P'}
      </text>
      {esp ? (
        <path
          d="M44 26V-26h9v52h9v-52h9v52h9v-52h9v52"
          fill="none"
          stroke="#cea450"
          strokeWidth="3"
        />
      ) : (
        <g data-reset="uno">
          <rect x="66" y="-11" width="24" height="23" fill="url(#steel)" />
          <circle cx="78" r="7" fill="#bc3c43" />
          <circle cx="47" r="4" fill={d13 ? '#ffc336' : '#523919'} />
        </g>
      )}
      <circle
        cx={-w / 2 + 43}
        cy="24"
        r="4"
        fill={power ? '#70f290' : '#42584d'}
      />
    </g>
  )
}
