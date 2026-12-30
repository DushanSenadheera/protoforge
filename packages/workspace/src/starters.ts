import type { Sensor } from '@protoforge/core'
import { jacket, make, terminals } from './geometry.ts'
import type { Project, Wire } from './types.ts'
type Starter = {
  id: string
  name: string
  first: Sensor
  second?: Sensor
  output?: 'lamp' | 'buzzer'
  hint: string
}
export const starters: Starter[] = [
  {
    id: 'cloud',
    name: 'Wi-Fi temperature station',
    first: 'temperature',
    output: 'lamp',
    hint: 'Run and connect in Wi-Fi. Successful delivery lights the lamp. A remote command can override it.',
  },
  {
    id: 'room',
    name: 'Room monitor',
    first: 'temperature',
    second: 'humidity',
    hint: 'Run and change either sensor. Watch Temp C and Humidity on the dashboard.',
  },
  {
    id: 'alarm',
    name: 'Motion alarm',
    first: 'pir',
    output: 'buzzer',
    hint: 'Run and click the motion dome to switch the alarm on and off.',
  },
  {
    id: 'night',
    name: 'Automatic night light',
    first: 'ambient',
    output: 'lamp',
    hint: 'Run and lower the light below 30% to turn on the lamp.',
  },
  {
    id: 'garden',
    name: 'Plant care reminder',
    first: 'soil',
    output: 'lamp',
    hint: 'Run and dry the soil below 30% to light the watering reminder.',
  },
  {
    id: 'parking',
    name: 'Parking sensor',
    first: 'ranger',
    output: 'buzzer',
    hint: 'Run and reduce the distance below 30 cm to trigger the alarm.',
  },
  {
    id: 'flood',
    name: 'Flood warning',
    first: 'rain',
    second: 'water',
    output: 'buzzer',
    hint: 'Run and raise rain above 60% or water above 85% to trigger the alarm.',
  },
]
export function starterProject(
  s: Starter,
  { hex, sketch }: { hex: string; sketch: string },
): Project {
  const parts = [
    make('uno', 'uno', { x: -175, y: 0 }),
    make(s.first, 'Sensor', { x: 100, y: -40 }),
  ]
  if (s.second) parts.push(make(s.second, 'Second', { x: 270, y: -40 }))
  if (s.output)
    parts.push(make(s.output, 'Output', { x: s.second ? 440 : 275, y: -40 }))
  const pins = terminals(parts),
    wires: Wire[] = []
  function connect(
    a: string,
    b: string,
    color: number,
    y: number,
    via?: number,
    returnY = 65,
  ) {
    const x = pins.get(a)!.x,
      end = pins.get(b)!.x
    const bends =
      via === undefined
        ? [
            { x, y },
            { x: end, y },
          ]
        : [
            { x, y },
            { x: via, y },
            { x: via, y: returnY },
            { x: end, y: returnY },
          ]
    wires.push({
      id: 'W' + (wires.length + 1),
      a,
      b,
      color: jacket[color],
      bends,
    })
  }
  for (const p of parts.slice(1)) {
    connect('uno.5V', p.id + '.VCC', 4, 175)
    connect('uno.GND', p.id + '.GND', 3, 155)
  }
  if (s.first === 'ranger') {
    connect('uno.D3', 'Sensor.TRIG', 2, -151, -10, 83)
    connect('uno.D2', 'Sensor.ECHO', 5, -137, 0)
  } else if (s.first === 'pir') connect('uno.D2', 'Sensor.OUT', 1, -137, 0)
  else connect('uno.A0', 'Sensor.OUT', 1, 135)
  if (s.second) connect('uno.A1', 'Second.OUT', 5, 115)
  if (s.output)
    connect('uno.D7', 'Output.IN', 0, -170, pins.get('Output.IN')!.x + 85)
  return {
    version: 1,
    name: s.name,
    parts,
    wires,
    hex,
    built: sketch,
    source: sketch,
  }
}
