import type { Load, Voltages } from '@protoforge/core'
import { library, type Part } from '@protoforge/workspace'

export function voltage(v: number | null | undefined) {
  return v === null ? 'Floating' : v === undefined ? '—' : v.toFixed(3) + ' V'
}
export function Measurements({
  part,
  volts,
  load,
}: {
  part: Part
  volts: Voltages
  load?: Load
}) {
  const pins = library[part.kind].pins
  if (!Object.keys(volts).length) return <p>Run to probe terminal voltages.</p>
  const shown =
    part.kind === 'breadboard'
      ? pins.filter((p) => volts[part.id + '.' + p.name] != null)
      : pins
  return (
    <div className="measure">
      <div className="overline">Live terminals</div>
      <div className="terminal-list">
        {shown.map((q) => (
          <div key={q.name}>
            <b>{q.name}</b>
            <span>{voltage(volts[part.id + '.' + q.name])}</span>
          </div>
        ))}
        {!shown.length && <p>No powered strips</p>}
      </div>
      {load && (
        <>
          <div>
            {part.kind === 'pot' || part.kind === 'joystick'
              ? 'Largest track current'
              : 'Current magnitude'}{' '}
            <b>{load.mA.toFixed(3)} mA</b>
          </div>
          <div>
            Power <b>{load.mW.toFixed(2)} mW</b>
          </div>
          {part.kind === 'diode' && (
            <div>{load.mA > 1e-6 ? 'Conducting' : 'Blocking'}</div>
          )}
          {part.kind === 'resistor' && load.mW > 250 && (
            <strong>Above the modeled ¼ W rating</strong>
          )}
        </>
      )}
    </div>
  )
}
