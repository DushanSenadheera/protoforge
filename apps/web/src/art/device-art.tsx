import type { ArtProps } from './types'

export function DeviceArt({
  kind,
  value = kind === 'ntc'
    ? 25
    : kind === 'ldr'
      ? 100
      : kind === 'slide'
        ? 0
        : 50,
  volts,
  rgb = [0, 0, 0],
}: ArtProps) {
  const pinLabels = (ns: string[], y: number, gap: number) => (
    <g fill="var(--text)" fontSize="10" fontWeight="bold" textAnchor="middle">
      {ns.map((n, i) => (
        <text key={n} x={(i - (ns.length - 1) / 2) * gap + 9} y={y}>
          {n}
        </text>
      ))}
    </g>
  )
  const metal = '#8595a9'
  const legs = (xs: number[], y: number) =>
    xs.map((x) => (
      <g key={x}>
        <path d={'M' + x + ' 0V' + y} stroke={metal} strokeWidth="6" />
        <path d={'M' + (x - 1) + ' 0V' + y} stroke="#dae5eb" strokeWidth="2" />
      </g>
    ))
  if (kind === 'supply' || kind === 'ground') {
    const power = kind === 'supply'
    return (
      <g
        fill="none"
        stroke={power ? '#df4553' : 'var(--label)'}
        strokeWidth="5"
        strokeLinecap="round"
      >
        <path
          d={
            power
              ? 'M0 36V-12M-22 -12H22'
              : 'M0 -36V2M-27 2H27M-17 13H17M-7 24H7'
          }
        />
        <circle
          cy={power ? 36 : -36}
          r="10"
          stroke="url(#brass)"
          fill="#263246"
          strokeWidth="3"
        />
        {power && (
          <text
            y="-22"
            textAnchor="middle"
            stroke="none"
            fontSize="20"
            fontWeight="700"
            fill="#c52a39"
          >
            +5 V
          </text>
        )}
      </g>
    )
  }
  if (kind === 'meter')
    return (
      <>
        {legs([-40, 40], 44)}
        <rect x="-74" y="-49" width="148" height="86" rx="12" fill="#bb7925" />
        <rect x="-74" y="-50" width="148" height="80" rx="12" fill="#ffbf43" />
        <rect x="-65" y="-41" width="130" height="44" rx="5" fill="#203b41" />
        <text
          textAnchor="middle"
          y="-11"
          fill="#adf6d1"
          fontFamily="monospace"
          fontSize="23"
        >
          {volts == null ? '— —' : volts.toFixed(3)} V
        </text>
        <path d="M-63 -38H63L-63 -22Z" fill="white" opacity=".08" />
        <text
          textAnchor="middle"
          y="20"
          fontSize="9"
          fontWeight="bold"
          fill="#644713"
        >
          V ⎓
        </text>
        {[-1, 1].map((i) => (
          <circle
            key={i}
            cx={i * 40}
            cy="43"
            r="10"
            fill={i < 0 ? '#df303b' : '#253041'}
            stroke="#ece5cd"
            strokeWidth="2"
          />
        ))}
        <text x="-46" y="25" fontWeight="800" fontSize="20" fill="#a32424">
          +
        </text>
        <text x="34" y="25" fontSize="20">
          −
        </text>
      </>
    )
  if (kind === 'diode')
    return (
      <>
        <path d="M-68 0H68" stroke={metal} strokeWidth="6" />
        <rect
          x="-38"
          y="-16"
          width="76"
          height="32"
          rx="5"
          fill="url(#carbon)"
        />
        <rect x="18" y="-16" width="10" height="32" fill="#d7e6ef" />
        <text x="-27" y="6" fontSize="10" fill="#fff" fontFamily="monospace">
          Si 0.7V
        </text>
        <text x="-58" y="-7" fontSize="10" fill="var(--text)">
          A
        </text>
        <text x="48" y="-7" fontSize="10" fill="var(--text)">
          K
        </text>
        <path d="M-32 -9H32" stroke="white" opacity=".23" strokeWidth="5" />
      </>
    )
  if (kind === 'slide')
    return (
      <>
        {legs([-38, 0, 38], 36)}
        <rect x="-56" y="-38" width="112" height="60" rx="6" fill="#768699" />
        <rect
          x="-56"
          y="-42"
          width="112"
          height="57"
          rx="6"
          fill="url(#steel)"
        />
        <rect x="-44" y="-31" width="88" height="36" rx="4" fill="#192632" />
        {pinLabels(['A', 'C', 'B'], 30, 38)}
        {[-50, 50].map((x) => (
          <circle
            key={x}
            cx={x}
            cy="-12"
            r="4"
            stroke="#708095"
            fill="#c8d6da"
          />
        ))}
        <g
          data-adjust="slide"
          style={{ cursor: 'pointer' }}
          transform={'translate(' + (value === 1 ? 23 : -23) + ' 0)'}
        >
          <rect
            x="-19"
            y="-35"
            width="38"
            height="36"
            rx="5"
            fill="url(#plastic)"
          />
          <path
            d="M-9 -29V-5M0 -29V-5M9 -29V-5"
            stroke="#79869a"
            strokeWidth="4"
          />
        </g>
      </>
    )
  if (kind === 'pot')
    return (
      <>
        {legs([-34, 0, 34], 50)}
        <rect x="-49" y="-50" width="98" height="84" rx="12" fill="#15659f" />
        {pinLabels(['1', 'W', '2'], 42, 34)}
        <circle cy="-10" r="39" fill="url(#nickel)" />
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d="M0 -46V-50"
            stroke="#fff"
            strokeWidth={i % 5 ? 1 : 2}
            transform={'rotate(' + (i * 13.5 - 135) + ' 0 -13)'}
          />
        ))}
        <g data-adjust="pot" style={{ cursor: 'ns-resize' }}>
          <title>Drag up or down to turn the dial</title>
          <circle
            cy="-13"
            r="32"
            fill="url(#dial)"
            stroke="#19283b"
            strokeWidth="2"
          />
          <path
            d="M0 -24V-40"
            transform={'rotate(' + (value * 2.7 - 135) + ' 0 -13)'}
            stroke="white"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cy="-13"
            r="24"
            stroke="#a2b6ce"
            strokeOpacity=".23"
            fill="none"
          />
        </g>
      </>
    )
  if (kind === 'ntc' || kind === 'ldr')
    return (
      <>
        {legs([-19, 19], 50)}
        <g data-adjust={kind} style={{ cursor: 'ns-resize' }}>
          <title>
            Drag vertically to change {kind === 'ntc' ? 'temperature' : 'light'}
          </title>
          {kind === 'ntc' ? (
            <>
              <ellipse
                cy="-14"
                rx="36"
                ry="39"
                fill={`hsl(${205 - Math.max(0, value - 25) * 2.6} 62% 42%)`}
                stroke="#12597a"
                strokeWidth="3"
              />
              <path
                d="M-23 -24Q-20 -39 -9 -40"
                stroke="#83cadc"
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
              />
              <text textAnchor="middle" fill="white" fontWeight="600" y="-5">
                103
              </text>
            </>
          ) : (
            <>
              <circle
                cy="-12"
                r="39"
                fill={`hsl(40 90% ${55 + Math.sqrt(value / 1000) * 34}%)`}
                stroke="#c8874f"
                strokeWidth="4"
              />
              <path
                d="M-22 13V-27H-11V4H0V-27H11V4H22V-30"
                stroke="#a94226"
                strokeWidth="6"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}
          <ellipse cy="-13" rx="36" ry="39" fill="url(#glass)" />
        </g>
        <rect x="-19" y="26" width="38" height="15" rx="5" fill="#2b3d52" />
        <text textAnchor="middle" y="37" fontSize="9" fill="white">
          {value}
          {kind === 'ntc' ? '°C' : ' lx'}
        </text>
      </>
    )
  if (kind === 'rgb') {
    const lit = rgb.some((i) => i >= 1)
    const color = lit
      ? 'rgb(' +
        rgb.map((v) => Math.round(255 * Math.min(1, v / 8))).join(',') +
        ')'
      : '#c1cdda'
    return (
      <>
        {legs([-37.5, -12.5, 12.5, 37.5], 55)}
        <path
          d="M-38 8V-19a38 38 0 0 1 76 0V8Z"
          fill={color}
          stroke="#8398b2"
          strokeWidth="2"
          style={lit ? { filter: 'drop-shadow(0 0 14px ' + color + ')' } : {}}
        />
        <path d="M-38 8V-19a38 38 0 0 1 76 0V8Z" fill="url(#glass)" />
        {pinLabels(['R', 'K', 'G', 'B'], 42, 25)}
        <rect
          x="-44"
          y="2"
          width="88"
          height="12"
          rx="5"
          fill={color}
          stroke={metal}
        />
        <path
          d="M-24 -13Q-25 -37 -7 -43"
          stroke="#fff"
          opacity=".6"
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />
        {['#ee4040', '#28384b', '#20bf81', '#3576ff'].map((c, i) => (
          <circle key={c} cx={25 * i - 37.5} cy="24" r="6" fill={c} />
        ))}
      </>
    )
  }
  return null
}
