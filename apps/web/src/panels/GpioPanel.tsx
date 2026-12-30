import { canDrive, CONTROLLER, espBoards, type ESP } from '@protoforge/core'
import type { Simulation } from '../simulation/useSimulation'

/** Manual pin levels for boards without firmware simulation. */
export function GpioPanel({
  kind,
  simulation: s,
}: {
  kind: ESP
  simulation: Simulation
}) {
  const { rows, analogInputs = [], analogMax, pinNote } = espBoards[kind]
  const volts = (pin: string) => s.volts[CONTROLLER + '.' + pin]
  return (
    <div className="gpio-panel">
      <b>3.3 V · Manual GPIO</b>
      <p>
        Run the circuit, then drive pins here. Z releases a pin for input. This
        mode solves the wiring without executing ESP firmware.
      </p>
      {pinNote && <p>{pinNote}</p>}
      {analogInputs.map((pin) => (
        <p key={pin}>
          {pin} input · {volts(pin)?.toFixed(2) ?? '—'} V
          {analogMax && ` (${analogMax} V range)`}
        </p>
      ))}
      {rows
        .flat()
        .sort((a, b) => a - b)
        .map((n) => {
          const pin = 'IO' + n,
            v = volts(pin)
          return (
            <label
              key={pin}
              style={{
                color: v != null && v > 3.31 ? 'var(--danger)' : undefined,
              }}
            >
              <b>{pin}</b>
              {canDrive(kind, pin) ? (
                <select
                  aria-label={pin + ' mode'}
                  disabled={s.playing || s.status !== 'Running'}
                  value={s.values[pin] ?? -1}
                  onChange={(e) => s.drive(pin, +e.target.value)}
                >
                  <option value="-1">Z · Input</option>
                  <option value="0">Low</option>
                  <option value="1">High</option>
                </select>
              ) : (
                <span>Input only</span>
              )}
              <span>{v == null ? '—' : v.toFixed(2) + ' V'}</span>
            </label>
          )
        })}
    </div>
  )
}
