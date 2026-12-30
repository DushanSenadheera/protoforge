const finishes = {
  steel: ['#586674', '#d4dde3', '#fbffff', '#a2aeb8', '#536170'],
  nickel: ['#eef6fa', '#b4c2cb', '#697b8d'],
  enamel: ['#74492b', '#f1c482', '#ffdeab', '#dbaa64', '#885231'],
  carbon: ['#131c27', '#4c5665', '#222e3f', '#101724'],
  pcb: ['#078c97', '#06798a', '#005666'],
  header: ['#384253', '#090f1c', '#232d3d'],
  case: ['#ffffff', '#edf1f5', '#c8d0de'],
  brass: ['#8a5422', '#edbf5b', '#fff1b6', '#b3742d'],
  lens: ['#fff9f5', '#ffa094', '#ed2539', '#980b26'],
  plastic: ['#43516a', '#253043', '#101927'],
}
export function Materials() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {Object.entries(finishes).map(([name, colors]) => (
          <linearGradient key={name} id={name} x1="0" y1="0" x2="0" y2="1">
            {colors.map((color, i) => (
              <stop
                key={color + i}
                offset={i / (colors.length - 1)}
                stopColor={color}
              />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="dial" cx=".32" cy=".24" r=".82">
          <stop stopColor="#64758a" />
          <stop offset="0.55" stopColor="#354259" />
          <stop offset="1" stopColor="#1a2334" />
        </radialGradient>
        <radialGradient id="glass" cx=".33" cy=".2" r=".83">
          <stop stopColor="#fff" stopOpacity=".58" />
          <stop offset=".53" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#111d32" stopOpacity=".34" />
        </radialGradient>
      </defs>
    </svg>
  )
}
