# Adding a board

## Another ATmega328P board

1. Add a profile to `avrBoards` in [boards.ts](../../packages/core/src/boards.ts) with its Arduino CLI target and application flash size. List analog-only pins such as A6 in `analogInputs`. This table is also the compiler's allowlist.
2. Add the pin layout to `library` in [catalog.ts](../../packages/workspace/src/catalog.ts). Uno shapes can use `unoProfile` and dual-row boards can use `compact`.
3. Map the kind to artwork in [Art.tsx](../../apps/web/src/art/Art.tsx).
4. Add the board to [boards.test.ts](../../tests/e2e/boards.test.ts), including its `ARDUINO_AVR_` macro.

## A board with manual GPIO only

Add a profile to `espBoards` with its GPIO numbers per header row, then follow steps 2 to 4.

## A different processor

Implement the `Machine` interface in [machine.ts](../../packages/simulator/src/machine.ts) and select it in `createMachine` in [session.ts](../../packages/simulator/src/session.ts). Everything else, including the solver, recording and replay, works through that interface.

A new processor also needs a compiler target, a firmware format next to [intel-hex.ts](../../packages/core/src/intel-hex.ts) and evidence that the emulator matches compiled sketches. AVR timing assumes 16 MHz. Boards with another clock need `CLOCK_HZ` to become part of the profile.
