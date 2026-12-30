import type { SerialByte } from '@protoforge/simulator'
import { parseReading } from '../network/readings'

export function Dashboard({ bytes }: { bytes: SerialByte[] }) {
  const rows = new Map<string, number[]>()
  for (const line of bytes
    .map((b) => String.fromCharCode(b.byte))
    .join('')
    .split('\n')
    .slice(0, -1)) {
    const reading = parseReading(line)
    if (!reading) continue
    const [key, value] = reading
    if (!rows.has(key) && rows.size >= 12) continue
    rows.set(key, [...(rows.get(key) ?? []).slice(-47), value])
  }
  return rows.size ? (
    <div className="telemetry">
      {[...rows].map(([key, series]) => {
        const min = Math.min(...series),
          span = Math.max(1, Math.max(...series) - min)
        return (
          <div key={key}>
            <small>{key}</small>
            <strong>{series.at(-1)}</strong>
            <svg viewBox="0 0 110 30">
              <polyline
                fill="none"
                stroke="var(--success)"
                strokeWidth="2"
                points={series
                  .map((n, i) =>
                    [
                      2 + (i * 106) / Math.max(1, series.length - 1),
                      27 - ((n - min) * 24) / span,
                    ].join(','),
                  )
                  .join(' ')}
              />
            </svg>
          </div>
        )
      })}
    </div>
  ) : (
    <span>
      Local dashboard · Print one reading per line, e.g.
      Serial.println("Light=80");
    </span>
  )
}
