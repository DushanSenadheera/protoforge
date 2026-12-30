import { jacket, make, terminals } from './geometry.ts'
import type { Project, Wire } from './types.ts'

export function example(hex: string, source: string): Project {
  return {
    version: 1,
    name: 'Blink circuit',
    source,
    built: source,
    hex,
    parts: [
      make('uno', 'uno', { x: -126, y: 31 }),
      make('resistor', 'R1', { x: 46, y: -148 }),
      make('led', 'L1', { x: 210, y: -14 }),
    ],
    wires: [
      { id: 'W1', a: 'uno.D7', b: 'R1.1', bends: [{ x: -107, y: -148 }] },
      {
        id: 'W2',
        a: 'R1.2',
        b: 'L1.A',
        bends: [
          { x: 152, y: -148 },
          { x: 152, y: 37 },
        ],
      },
      {
        id: 'W3',
        a: 'L1.K',
        b: 'uno.GND',
        bends: [
          { x: 226, y: 180 },
          { x: -141, y: 180 },
        ],
      },
    ],
  }
}
export function switchExample(hex: string, source: string): Project {
  const wires: Wire[] = []
  const link = (a: string, b: string, ...points: number[][]) =>
    wires.push({
      a,
      b,
      id: 'W' + wires.length,
      bends: points.map(([x, y]) => ({ x, y })),
    })
  link('uno.D7', 'R1.1', [-156, -165])
  link('R1.2', 'L1.A', [105, -165], [105, -59])
  link('L1.K', 'uno.GND', [259, -59], [259, 227], [-190, 227])
  link('uno.D8', 'R2.1', [-178, -128], [-341, -128], [-341, 167])
  link('R2.2', 'L2.A')
  link('L2.K', 'uno.GND', [259, 167], [259, 227], [-190, 227])
  link('uno.D2', 'B1.1', [-76, -119], [-10, -119])
  link('B1.3', 'uno.GND', [102, -24], [102, 117], [-190, 117])
  return {
    version: 1,
    name: 'Button & serial',
    hex,
    source,
    built: source,
    wires,
    parts: [
      make('uno', 'uno', { x: -175, y: 0 }),
      make('button', 'B1', { x: 34, y: 0 }),
      make('resistor', 'R1', { x: 0, y: -165 }),
      make('resistor', 'R2', { x: 0, y: 167 }),
      make('led', 'L1', { x: 181, y: -110 }),
      make('led', 'L2', { x: 181, y: 116 }),
    ],
  }
}

export function analogExample(hex: string, source: string): Project {
  return {
    version: 1,
    name: 'Analog dial',
    hex,
    source,
    built: source,
    parts: [
      make('uno', 'uno', { x: -154, y: 0 }),
      make('pot', 'P1', { x: 99, y: -32 }),
      make('meter', 'V1', { x: 290, y: -32 }),
      make('supply', 'VCC', { x: 133, y: -160 }),
      make('ground', 'GND', { x: 65, y: 148 }),
    ],
    wires: [
      { id: 'wa', a: 'P1.1', b: 'GND.GND', bends: [] },
      {
        id: 'wb',
        a: 'P1.2',
        b: 'VCC.5V',
        bends: [
          { x: 169, y: 18 },
          { x: 169, y: -124 },
        ],
      },
      {
        id: 'wc',
        a: 'P1.W',
        b: 'uno.A0',
        bends: [
          { x: 99, y: 87 },
          { x: 23, y: 87 },
          { x: 23, y: 110 },
          { x: -103, y: 110 },
        ],
      },
      {
        id: 'wd',
        a: 'P1.W',
        b: 'V1.+',
        bends: [
          { x: 99, y: 87 },
          { x: 250, y: 87 },
        ],
      },
      { id: 'we', a: 'V1.-', b: 'GND.GND', bends: [{ x: 330, y: 112 }] },
    ],
  }
}

export function pwmExample(hex: string, source: string): Project {
  const wires: Wire[] = []
  function link(a: string, b: string, color: number, ...points: number[][]) {
    wires.push({
      id: 'w' + wires.length,
      a,
      b,
      color: jacket[color],
      bends: points.map(([x, y]) => ({ x, y })),
    })
  }
  link('uno.D11', 'R1.1', 4, [-202, -196])
  link('uno.D10', 'R2.1', 1, [-186, -132])
  link('uno.D9', 'R3.1', 5, [-170, -68])
  link('R1.2', 'L1.R', 4, [184, -196], [184, -27], [252.5, -27])
  link('R2.2', 'L1.G', 1, [198, -132], [198, -15], [302.5, -15])
  link('R3.2', 'L1.B', 5, [212, -68], [212, -3], [327.5, -3])
  link('L1.K', 'uno.GND', 3, [277.5, 215], [-166, 215])
  link('P1.1', 'uno.GND', 3, [96, 215], [-166, 215])
  link('P1.W', 'uno.A0', 0, [130, 187], [-100, 187])
  link('P1.2', 'uno.5V', 4, [164, 200], [-198, 200])
  return {
    version: 1,
    name: 'RGB mixer',
    source,
    built: source,
    hex,
    wires,
    parts: [
      make('uno', 'uno', { x: -151, y: 25 }),
      ...[1, 2, 3].map((n) =>
        make('resistor', 'R' + n, { x: 100, y: -260 + n * 64 }),
      ),
      make('rgb', 'L1', { x: 290, y: -115 }),
      make('pot', 'P1', { x: 130, y: 99 }),
    ],
  }
}

export function servoExample(hex: string, source: string): Project {
  const wires: Wire[] = []
  function link(a: string, b: string, color: number, ...points: number[][]) {
    wires.push({
      id: 'w' + wires.length,
      a,
      b,
      color: jacket[color],
      bends: points.map(([x, y]) => ({ x, y })),
    })
  }
  link('uno.D9', 'S.SIG', 2, [-221, -178], [375, -178], [375, -28])
  link('uno.D2', 'J.SW', 0, [-103, -146], [180, -146], [180, 113])
  link('uno.A0', 'J.X', 1, [-151, 157], [80, 157])
  link('uno.A1', 'J.Y', 5, [-135, 175], [115, 175])
  link('J.GND', 'uno.GND', 3, [10, 190], [-217, 190])
  link('J.V+', 'uno.5V', 4, [45, 208], [-249, 208])
  link('S.GND', 'J.GND', 3, [241, 190], [10, 190])
  link('S.V+', 'J.V+', 4, [286, 208], [45, 208])
  return {
    version: 1,
    hex,
    source,
    built: source,
    name: 'Joystick servo',
    parts: [
      make('uno', 'uno', { x: -202, y: 10 }),
      make('joystick', 'J', { x: 80, y: 40 }),
      make('servo', 'S', { x: 286, y: -93 }),
    ],
    wires,
  }
}
export function relayExample(): Project {
  const parts = [
    make('supply', 'V', { x: -205, y: -136 }),
    make('ground', 'G', { x: 228, y: 126 }),
    make('relay', 'K', { x: -30, y: 0 }),
    make('reed', 'R', { x: -190, y: 10 }),
    make('motor', 'M', { x: 150, y: -67 }),
    make('ammeter', 'I', { x: -68, y: 140 }),
  ]
  const wires: Wire[] = []
  function link(a: string, b: string, color: number, ...points: number[][]) {
    wires.push({
      id: 'w' + wires.length,
      a,
      b,
      color: jacket[color],
      bends: points.map(([x, y]) => ({ x, y })),
    })
  }
  link('V.5V', 'R.1', 4, [-256, -100])
  link('R.2', 'K.A1', 0, [-110, 16], [-110, -75], [-65, -75])
  link('K.A2', 'G.GND', 3, [5, -158], [228, -158])
  link('V.5V', 'K.COM', 4, [-275, -100], [-275, 76], [-30, 76])
  link('K.NO', 'M.+', 1, [114, 56])
  link('M.-', 'I.+', 5, [186, 202], [-108, 202])
  link('I.-', 'G.GND', 3, [15, 184], [15, 90])
  return {
    name: 'Magnetic motor',
    version: 1,
    parts,
    wires,
    source: '',
    built: '',
    hex: '',
  }
}

// Editable example. Arduino CLI builds these files on explicit user request.
export function modularBlink(): Project {
  return {
    ...example(
      '',
      `#include "src/led/indicator.h"

void setup() {
  beginIndicator();
}

void loop() {
  blinkIndicator(500);
}
`,
    ),
    name: 'Modular blink',
    version: 2,
    built: '',
    files: [
      { path: 'src/', text: '' },
      { path: 'src/led/', text: '' },
      {
        path: 'src/led/indicator.h',
        text: `#pragma once

void beginIndicator();
void blinkIndicator(unsigned long interval);
`,
      },
      {
        path: 'src/led/indicator.cpp',
        text: `#include <Arduino.h>
#include "indicator.h"

constexpr byte indicatorPin = 7;

void beginIndicator() {
  pinMode(indicatorPin, OUTPUT);
}

void blinkIndicator(unsigned long interval) {
  digitalWrite(indicatorPin, HIGH);
  delay(interval);
  digitalWrite(indicatorPin, LOW);
  delay(interval);
}
`,
      },
    ],
  }
}

export function gpioExample(): Project {
  const p = example('', '')
  p.name = 'ESP32 GPIO · IO4'
  p.parts[0] = make('esp32', 'uno', { x: -126, y: 31 })
  p.wires[0].a = 'uno.IO4'
  const pins = terminals(p.parts)
  const pin = pins.get('uno.IO4')!
  p.wires[0].bends = [
    { x: pin.x, y: 120 },
    { x: 58, y: 120 },
    { x: 58, y: -110 },
    { x: 12, y: -110 },
  ]
  p.wires[2].bends = [
    { x: 226, y: 180 },
    { x: 100, y: 180 },
    { x: 100, y: -82 },
    { x: pins.get('uno.GND')!.x, y: -82 },
  ]
  return p
}
