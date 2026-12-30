import { CLOCK_HZ } from '@protoforge/core'
import type { SerialByte } from '@protoforge/simulator'

export function SerialMonitor({ bytes }: { bytes: SerialByte[] }) {
  const lines: { cycle: number; text: string }[] = []
  for (const b of bytes) {
    let line = lines.at(-1)
    if (!line || line.text.endsWith('\n')) {
      line = { cycle: b.cycle, text: '' }
      lines.push(line)
    }
    line.text += String.fromCharCode(b.byte)
  }
  return (
    <>
      {bytes.length === 4096 && <div>Showing latest 4096 bytes</div>}
      {lines.length
        ? lines.reverse().map((l, i) => (
            <div key={i}>
              <em>{(l.cycle / CLOCK_HZ).toFixed(6)} s</em>
              {l.text.trimEnd()}
            </div>
          ))
        : 'USART0 · Waiting for transmitted bytes…'}
    </>
  )
}
