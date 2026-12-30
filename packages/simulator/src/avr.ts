import {
  CPU,
  avrInstruction,
  AVRIOPort,
  AVRTimer,
  timer0Config,
  timer1Config,
  timer2Config,
  portBConfig,
  portCConfig,
  portDConfig,
  PinState,
  AVRADC,
  adcConfig,
  AVRUSART,
  usart0Config,
} from 'avr8js'
import { CLOCK_HZ, CONTROLLER, type Drives } from '@protoforge/core'
import type { Machine } from './machine.ts'

const SRAM_BYTES = 2048
const SERIAL_INPUT_LIMIT = 512
const rail = (pin: string) => CONTROLLER + '.' + pin

/** ATmega328P at 16 MHz. The only module that touches the AVR8js API. */
export function createAvr(
  words: Uint16Array,
  analogInputs: readonly string[] = [],
): Machine {
  const cpu = new CPU(words, SRAM_BYTES)
  for (const timer of [timer0Config, timer1Config, timer2Config])
    new AVRTimer(cpu, timer)
  const adc = new AVRADC(cpu, adcConfig)
  const uart = new AVRUSART(cpu, usart0Config, CLOCK_HZ)
  const incoming: number[] = []
  function nextByte() {
    if (!uart.rxBusy && incoming.length && uart.writeByte(incoming[0]))
      incoming.shift()
  }
  uart.onRxComplete = nextByte
  const bytes: { cycle: number; byte: number }[] = []
  uart.onByteTransmit = (byte) => {
    bytes.push({ cycle: cpu.cycles, byte })
  }
  const ports = [portDConfig, portBConfig, portCConfig].map(
    (c) => new AVRIOPort(cpu, c),
  )
  // ADC-only channels, for example A6 and A7 on the Nano.
  const adcOnly = analogInputs.map((name) => ({
    id: rail(name),
    channel: Number(name.slice(1)),
  }))
  const pins = Array.from({ length: 20 }, (_, i) => {
    const n = i < 8 ? 0 : i < 14 ? 1 : 2
    return {
      port: ports[n],
      index: i - [0, 8, 14][n],
      id: rail(i < 14 ? 'D' + i : 'A' + (i - 14)),
      analog: i >= 14,
      last: false,
    }
  })
  let dirty = true
  for (const port of ports)
    port.addListener(() => {
      dirty = true
    })
  function read() {
    dirty = false
    const drives: Drives = { [rail('GND')]: 0, [rail('5V')]: 5 }
    for (const { port, index, id } of pins) {
      const state = port.pinState(index)
      drives[id] =
        state === PinState.High
          ? 5
          : state === PinState.Low
            ? 0
            : state === PinState.InputPullUp
              ? 'pullup'
              : null
    }
    for (const { id } of adcOnly) drives[id] = null
    return drives
  }
  return {
    get cycles() {
      return cpu.cycles
    },
    get pc() {
      return cpu.pc
    },
    receive(text) {
      if (incoming.length + text.length > SERIAL_INPUT_LIMIT)
        throw Error('Serial input queue full')
      for (const c of text) incoming.push(c.charCodeAt(0))
      nextByte()
    },
    drain: () => bytes.splice(0),
    read,
    feedback(values) {
      for (const { id, channel } of adcOnly)
        adc.channelValues[channel] = values[id] ?? 0
      for (const p of pins) {
        const v = values[p.id]
        if (p.analog)
          adc.channelValues[p.index] =
            v ?? (p.port.pinState(p.index) === PinState.High ? 5 : 0)
        if (v === undefined) continue
        if (v === null || v <= 1.5) p.last = false
        else if (v >= 3) p.last = true
        p.port.setPin(p.index, p.last)
      }
    },
    advance(limit) {
      while (!dirty && cpu.cycles < limit) {
        avrInstruction(cpu)
        cpu.tick()
      }
      return dirty ? read() : null
    },
  }
}
