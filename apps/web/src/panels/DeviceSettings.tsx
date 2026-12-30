import { adjustable, controls, resistance } from '@protoforge/core'
import type { Kind } from '@protoforge/workspace'

/** Input for a part's simulated environment or position. */
export function DeviceSettings({
  kind,
  value,
  change,
  locked,
}: {
  kind: Kind
  value: number
  change: (value: number) => void
  locked: boolean
}) {
  if (!adjustable(kind)) return null
  if (kind === 'joystick')
    return (
      <div className="settings">
        {['X', 'Y'].map((axis, i) => (
          <label key={axis}>
            {axis} axis <b>{i ? Math.floor(value / 101) : value % 101}%</b>
            <input
              type="range"
              aria-label={axis + ' axis'}
              disabled={locked}
              min={0}
              max={100}
              value={i ? Math.floor(value / 101) : value % 101}
              onChange={(e) =>
                change(
                  i
                    ? (value % 101) + 101 * e.target.valueAsNumber
                    : value - (value % 101) + e.target.valueAsNumber,
                )
              }
            />
          </label>
        ))}
        <button className="load" disabled={locked} onClick={() => change(5100)}>
          Center stick
        </button>
      </div>
    )
  if (kind === 'pir')
    return (
      <button
        className="load"
        disabled={locked}
        onClick={() => change(1 - value)}
      >
        {value ? 'Clear motion' : 'Simulate motion'}
      </button>
    )
  if (kind === 'reed')
    return (
      <button
        className="load"
        disabled={locked}
        onClick={() => change(1 - value)}
      >
        {value ? 'Remove magnet' : 'Bring magnet near'}
      </button>
    )
  const { label, min, max, unit } = controls[kind]
  return (
    <div className="settings">
      <label>
        {label}
        <b>{kind === 'slide' ? (value ? 'B' : 'A') : value + ' ' + unit}</b>
        {kind === 'slide' ? (
          <button
            disabled={locked}
            className="load"
            onClick={() => change(1 - value)}
          >
            Switch to {value ? 'A' : 'B'}
          </button>
        ) : (
          <input
            disabled={locked}
            type="range"
            aria-label={label}
            min={min}
            max={max}
            value={value}
            onChange={(e) => change(e.target.valueAsNumber)}
          />
        )}
      </label>
      {(kind === 'ntc' || kind === 'ldr') && (
        <p>
          Model resistance · {(resistance(kind, value) / 1000).toFixed(2)} kΩ
        </p>
      )}
    </div>
  )
}
