import {
  analogExample,
  example,
  gpioExample,
  modularBlink,
  pwmExample,
  relayExample,
  servoExample,
  switchExample,
  type Project,
} from '@protoforge/workspace'
import type { Monitor } from '../panels/Console'
import type { Firmware } from './firmware'

export type ExampleEntry = {
  title: string
  /** Folder in examples/ whose build is required. */
  sketch?: string
  create: (hex: string, source: string) => Project
  /** Part to open in the Inspector. */
  select?: string
  monitor?: Monitor
}
export const blinkProject = (fw: Firmware) =>
  example(fw[7]?.hex ?? '', fw[7]?.sketch ?? '')

/** Interactive demonstrations, shown above the parts list. */
export const demos: ExampleEntry[] = [
  {
    title: 'ESP32 GPIO example',
    create: gpioExample,
    select: 'uno',
    monitor: 'Pins',
  },
  {
    title: 'Joystick servo example',
    sketch: 'servo',
    create: servoExample,
    select: 'J',
    monitor: 'Serial',
  },
  {
    title: 'Magnetic motor example',
    create: relayExample,
    select: 'K',
    monitor: 'GPIO',
  },
  {
    title: 'RGB mixer example',
    sketch: 'pwm',
    create: pwmExample,
    select: 'P1',
    monitor: 'GPIO',
  },
  {
    title: 'Analog dial example',
    sketch: 'analog',
    create: analogExample,
    select: 'P1',
    monitor: 'Serial',
  },
]
/** Starting points for writing code. */
export const basics: ExampleEntry[] = [
  { title: 'Multi-file blink example', create: modularBlink, monitor: 'GPIO' },
  {
    title: 'Button & serial example',
    sketch: 'switch',
    create: switchExample,
    monitor: 'Serial',
  },
]
