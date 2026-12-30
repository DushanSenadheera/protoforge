import { CLOCK_HZ } from '@protoforge/core'
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react'
import type { ReactNode } from 'react'
import { hosted } from '../hosting'
import { NetworkPanel } from '../network/network'
import type { Workbench } from '../workbench/useWorkbench'
import { Dashboard } from './Dashboard'
import { SerialMonitor } from './SerialMonitor'

/** Monitor tabs. Add an entry to offer another view of a run. */
const monitors = {
  GPIO: (bench) => <GpioLog bench={bench} />,
  Serial: ({ simulation }) => <SerialMonitor bytes={simulation.serial} />,
  Pins: ({ simulation }) => <PinReadings {...simulation} />,
  Dashboard: ({ simulation }) => <Dashboard bytes={simulation.serial} />,
  'Wi-Fi': ({ avr, simulation }) =>
    avr ? (
      <NetworkPanel net={simulation.network} />
    ) : (
      'Wi-Fi gateway requires an AVR board.'
    ),
} satisfies Record<string, (bench: Workbench) => ReactNode>
export type Monitor = keyof typeof monitors
const names = Object.keys(monitors) as Monitor[]

export function Console({
  bench,
  monitor,
  show,
  expanded,
  toggle,
}: {
  bench: Workbench
  monitor: Monitor
  show: (monitor: Monitor) => void
  expanded: boolean
  toggle: () => void
}) {
  const { simulation: s, avr, project } = bench
  const paused = !!avr && s.status === 'Paused'
  return (
    <div className="console">
      <div className="debugbar">
        {names.map((name) => (
          <button
            key={name}
            className={monitor === name ? 'chosen' : ''}
            onClick={() => show(name)}
          >
            {name}
          </button>
        ))}
        {paused && (
          <button onClick={s.step} title="Step one instruction">
            Step
          </button>
        )}
        {s.events.length > 0 && !s.dropped && (
          <button
            title="Replay recorded inputs"
            onClick={() => s.replay(project)}
          >
            {s.playing ? 'Restart replay' : 'Replay'}
          </button>
        )}
        <button className="bar" onClick={toggle}>
          <Terminal />
          <span className={'status ' + s.status}>{s.status}</span>
          <div className="spacer" />
          <small>{(s.cycle / CLOCK_HZ).toFixed(3)} s</small>
          {expanded ? <ChevronDown /> : <ChevronUp />}
        </button>
      </div>
      {expanded && (
        <div className={monitor === 'Wi-Fi' ? 'trace network-trace' : 'trace'}>
          {paused && (
            <div data-debug-cycle={s.cycle}>
              Cycle {s.cycle} · PC 0x{s.pc.toString(16)} (words)
            </div>
          )}
          {s.dropped && <div>Input log full · replay unavailable</div>}
          {monitors[monitor](bench)}
        </div>
      )}
    </div>
  )
}

function PinReadings({
  pins,
  cycle,
}: {
  pins: Record<string, number | null>
  cycle: number
}) {
  return (
    <div className="readings">
      {Object.entries(pins).map(([pin, v]) => (
        <span key={pin}>
          {pin.split('.')[1]}{' '}
          {v === null
            ? 'floating'
            : v.toFixed(2) + ' V' + (v > 1.5 && v < 3 ? ' ?' : '')}
        </span>
      ))}
      {!cycle && 'Run to inspect pins'}
    </div>
  )
}

function GpioLog({ bench }: { bench: Workbench }) {
  const { simulation: s, avr, esp, ready } = bench
  if (s.log.length) return s.log.map((line, i) => <div key={i}>{line}</div>)
  return (
    <>
      <div>
        <em>SYS</em>{' '}
        {avr
          ? 'AVR8js · ATmega328P · 16 MHz'
          : esp
            ? 'ESP · Manual GPIO in Inspector'
            : 'DC circuit · 5 V and ground required'}
      </div>
      <div>
        <em>GPIO</em>{' '}
        {s.error ||
          (avr && !ready
            ? hosted
              ? 'Load matching AVR HEX.'
              : 'Compile the sketch or load matching AVR HEX.'
            : 'Waiting for signal changes…')}
      </div>
    </>
  )
}
