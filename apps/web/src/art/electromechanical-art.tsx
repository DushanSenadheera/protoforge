import { library } from '@protoforge/workspace'
import type { ArtProps } from './types'

export function ElectromechanicalArt({
  kind,
  value = kind === 'joystick' ? 5100 : 0,
  angle,
  segments = [],
  volts,
  held,
}: ArtProps) {
  const label = (
    text: string,
    x: number,
    y: number,
    size = 10,
    color = 'white',
  ) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={color}
      fontFamily="monospace"
      fontWeight="bold"
      fontSize={size}
    >
      {text}
    </text>
  )
  const box = (w: number, h: number, color: string, y = 0) => (
    <rect
      x={-w / 2}
      y={y - h / 2}
      width={w}
      height={h}
      rx="7"
      fill={color}
      stroke="#26374a"
      strokeWidth="1.5"
    />
  )
  const legs = library[kind].pins.map((p) => (
    <g key={p.name}>
      <path
        d={`M${p.x} ${p.y * 0.55}V${p.y}`}
        stroke="#748492"
        strokeWidth="6"
      />
      <path
        d={`M${p.x - 1} ${p.y * 0.55}V${p.y}`}
        stroke="#e9edf2"
        strokeWidth="2"
      />
    </g>
  ))
  const names = (y: number) =>
    library[kind].pins.map((p) => (
      <g key={p.name}>{label(p.name, p.x, Math.sign(p.y) * y + 3, 9)}</g>
    ))
  switch (kind) {
    case 'motor':
      return (
        <>
          {legs}
          {box(112, 94, '#d18317', -4)}
          {box(112, 90, '#ffc742', -10)}
          <circle cy="-10" r="41" fill="url(#steel)" stroke="#885810" />
          <circle cy="-10" r="32" fill="url(#carbon)" />
          <g
            transform={'rotate(' + (angle ?? 0) + ' 0 -10)'}
            data-angle={angle}
          >
            {[0, 120, 240].map((a) => (
              <path
                key={a}
                transform={'rotate(' + a + ' 0 -10)'}
                d="M0 -10Q-21 -25 0 -39Q16 -33 0 -10"
                fill="#8ad2df"
              />
            ))}
            <circle cy="-10" r="8" fill="url(#brass)" />
          </g>
          {label('+', -36, 32, 14, '#ba2125')}
          {label('−', 36, 32, 14, '#23354c')}
        </>
      )
    case 'servo':
      return (
        <>
          {legs}
          {box(154, 24, '#195cb2')}
          {box(116, 88, '#163e89', 4)}
          {box(116, 87, '#2a74d0', -2)}
          {[-68, 68].map((x) => (
            <circle key={x} cx={x} r="5" fill="#c7d4e9" />
          ))}
          <circle
            cy="-10"
            r="33"
            fill="#17448c"
            stroke="#86b4e7"
            strokeWidth="2"
          />
          <g
            data-angle={angle}
            transform={'rotate(' + ((angle ?? 90) - 90) + ' 0 -10)'}
          >
            <path
              d="M-12 -10L-6 -61Q0 -70 6 -61L12 -10Z"
              fill="url(#case)"
              stroke="#62738a"
            />
            {[-56, -46, -36].map((y) => (
              <circle key={y} cy={y} r="2.5" fill="#374f76" />
            ))}
            <circle cy="-10" r="13" fill="#edf0f5" />
            <circle cy="-10" r="6" fill="url(#steel)" />
          </g>
          {label(angle == null ? 'SERVO' : Math.round(angle) + '°', 0, 14)}
          {names(32)}
        </>
      )
    case 'seven':
      return (
        <>
          {legs}
          {box(142, 144, '#151b28')}
          {names(64)}
          <g transform="skewX(-5)">
            {[
              [0, -50, 0],
              [30, -25, 90],
              [30, 25, 90],
              [0, 50, 0],
              [-30, 25, 90],
              [-30, -25, 90],
              [0, 0, 0],
            ].map(([x, y, r], i) => (
              <path
                key={i}
                transform={`translate(${x} ${y}) rotate(${r})`}
                d="M-24 0L-18 -5H18L24 0L18 5H-18Z"
                fill={segments[i] >= 1 ? '#ff4147' : '#452732'}
              />
            ))}
          </g>
          <circle
            cx="49"
            cy="49"
            r="6"
            fill={segments[7] >= 1 ? '#ff4147' : '#452732'}
          />
        </>
      )
    case 'relay':
      return (
        <>
          {legs}
          {box(142, 88, '#143658')}
          {box(142, 86, '#1476ae', -4)}
          {names(34)}
          {label('DC 5V · SPDT', 0, -17, 11)}
          <path
            d="M-48 21V1H-31M48 21V1H31M0 21V14"
            stroke="white"
            fill="none"
            strokeWidth="3"
          />
          <path
            d={volts ? 'M0 14L31 1' : 'M0 14L-31 1'}
            stroke="#ffd374"
            strokeWidth="4"
          />
          <circle cx="51" cy="-21" r="4" fill={volts ? '#93ff74' : '#183d50'} />
        </>
      )
    case 'joystick':
      return (
        <>
          {legs}
          {box(168, 130, 'url(#pcb)', -9)}
          {names(44)}
          {[-70, 70].flatMap((x) =>
            [-60, 29].map((y) => (
              <circle
                key={x + ',' + y}
                cx={x}
                cy={y}
                r="6"
                fill="#364d5b"
                stroke="#d4b66c"
                strokeWidth="2"
              />
            )),
          )}
          <circle cy="-14" r="55" fill="url(#steel)" />
          <circle cy="-14" r="48" fill="#17212b" />
          <g
            data-stick="true"
            transform={`translate(${((value % 101) - 50) * 0.47} ${-14 - (Math.floor(value / 101) - 50) * 0.47})`}
            style={{ cursor: 'grab' }}
          >
            <circle
              r={held ? 28 : 35}
              fill="url(#dial)"
              stroke="#091320"
              strokeWidth="4"
            />
            <circle r="23" fill="none" stroke="#8393a4" />
            {label('✛', 0, 6, 18)}
          </g>
        </>
      )
    case 'tilt':
      return (
        <>
          {legs}
          <g data-adjust="tilt" style={{ cursor: 'ns-resize' }}>
            {box(66, 90, '#526477', -8)}
            <rect
              x="-20"
              y="-41"
              width="40"
              height="50"
              fill="#1b2a3c"
              rx="18"
            />
            <circle cy={value >= 30 ? -27 : -5} r="13" fill="url(#steel)" />
            {label(value + '°', 0, 26, 13)}
          </g>
        </>
      )
    case 'reed':
      return (
        <g data-adjust="reed" style={{ cursor: 'pointer' }}>
          <rect
            x="-49"
            y="-5"
            width="98"
            height="22"
            rx="11"
            fill="#bbe3db"
            stroke="#638689"
            strokeWidth="2"
          />
          <path
            d={value ? 'M-66 6H66' : 'M-66 6H-23L5 1M66 6H23L-5 11'}
            stroke="#465568"
            fill="none"
            strokeWidth="4"
          />
          <g
            opacity={value ? 1 : 0.35}
            transform={'translate(0 ' + (value ? 0 : -7) + ')'}
          >
            <path d="M-21 -16H0" stroke="#dd4754" strokeWidth="12" />
            <path d="M0 -16H21" stroke="#416bcc" strokeWidth="12" />
          </g>
        </g>
      )
    case 'force':
      return (
        <>
          {legs}
          <g data-adjust="force" style={{ cursor: 'ns-resize' }}>
            <path d="M-18 51V-18H18V51" fill="#bf873a" />
            <circle
              cy="-19"
              r="48"
              fill="#233646"
              stroke="#a5b6b8"
              strokeWidth="4"
            />
            <circle cy="-19" r={9 + value * 0.32} fill="#23b6aa" />
            <circle
              cy="-19"
              r="39"
              stroke="white"
              strokeDasharray="2 4"
              fill="none"
            />
            {label(value + ' N', 0, -15, 13)}
          </g>
        </>
      )
    case 'probe':
      return (
        <>
          <path d="M-62 0H-14" stroke="#8d98a8" strokeWidth="7" />
          <g transform="translate(15)">
            {box(100, 53, 'url(#carbon)')}
            {label(
              volts === undefined
                ? 'LOGIC'
                : volts === null
                  ? 'Z'
                  : volts <= 1.5
                    ? 'LOW'
                    : volts >= 3
                      ? 'HIGH'
                      : '?',
              0,
              5,
              16,
              volts == null ? 'white' : volts >= 3 ? '#ff8577' : '#59e6d8',
            )}
          </g>
        </>
      )
    case 'ammeter':
      return (
        <>
          {legs}
          {box(144, 78, '#267e87', -8)}
          {box(125, 40, '#112734', -18)}
          {label(
            volts == null ? '— mA' : volts.toFixed(2) + ' mA',
            0,
            -12,
            17,
            '#9dfada',
          )}
          {names(19)}
        </>
      )
    default:
      return null
  }
}
