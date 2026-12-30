# Testing

| Command                  | Covers                                               | Needs                                      |
| ------------------------ | ---------------------------------------------------- | ------------------------------------------ |
| `npm run test:unit`      | Logic in Node                                        | Nothing else                               |
| `npm run test:e2e`       | Built editor in Chromium with real compiled firmware | `npm run build`, macOS toolchain, Chromium |
| `npm run test:container` | Docker image, limits and compiler over HTTP          | Docker                                     |
| `npm test`               | Formatting, types, build, unit and browser suites    | macOS toolchain, Chromium                  |

Browser suites run four at a time. Each starts its own server on a free port with a fresh browser profile. Screenshots go to `dist/screenshots`.

## Unit suites

| Suite                                                      | Checks                                                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [solver](../tests/unit/solver.test.ts)                     | Dividers, LED networks, wire order, floating nodes, shorts, invalid parts, reused solver against a fresh one |
| [devices](../tests/unit/devices.test.ts)                   | Each device family, module supply, motor motion, ranger timing                                               |
| [session](../tests/unit/session.test.ts)                   | Machine code driving an LED, batch independence, averaging, scheduled inputs, manual GPIO, invalid commands  |
| [project](../tests/unit/project.test.ts)                   | Bundled projects, every catalog part, geometry independence, rejected files                                  |
| [simulation-state](../tests/unit/simulation-state.test.ts) | Message projection, recording and replay                                                                     |
| [firmware-image](../tests/unit/firmware-image.test.ts)     | HEX parsing and damage                                                                                       |
| [architecture](../tests/unit/architecture.test.ts)         | Allowed imports                                                                                              |
| [tokens](../tests/unit/tokens.test.ts)                     | Syntax colors, multi-line comments and strings, long lines                                                   |

## Browser suites

| Suite                                                 | Checks                                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [firmware-bench](../tests/e2e/firmware-bench.test.ts) | Exact repetition over 84 million cycles with three batch sizes, blink timing within 1%, rewiring, faults, pause latency |
| [compile](../tests/e2e/compile.test.ts)               | Request checks, rejected paths, diagnostics, nested sources, buttons, stepping, replay after reload                     |
| [workspace](../tests/e2e/workspace.test.ts)           | Placing, wiring, moving, undo, export, import, HEX loading, narrow layout                                               |
| [library](../tests/e2e/library.test.ts)               | Categories, search, analog readings and replay                                                                          |
| [devices](../tests/e2e/devices.test.ts)               | PWM averages, reset, breadboard circuit, wire editing, overload warning                                                 |
| [expansion](../tests/e2e/expansion.test.ts)           | Joystick servo and relay motor circuits                                                                                 |
| [iot](../tests/e2e/iot.test.ts)                       | Beginner projects, local and intercepted HTTPS webhooks, offline replay                                                 |
| [security](../tests/e2e/security.test.ts)             | Content policy, compiler file size limit, host files hidden from sketches                                               |
| [boards](../tests/e2e/boards.test.ts)                 | Compiler target of each AVR board, Nano A7, manual ESP GPIO                                                             |
| [theme](../tests/e2e/theme.test.ts)                   | System theme, saved choice                                                                                              |
| [hosted](../tests/e2e/hosted.test.ts)                 | Static build: Netlify headers, example run, no compiler or local webhook                                                |
| [editor](../tests/e2e/editor.test.ts)                 | Syntax colors and their alignment with the text while scrolling                                                         |

## Container suite

[container](../tests/container/container.test.ts) builds nothing itself. `npm run test:container` builds the image first, then starts a separate Compose project on port 4199. Set `PROTOFORGE_TEST_PORT` to change it. The suite checks compilation for each AVR board, request checks, the file size limit, cleanup, cancellation, privileges, blocked internet access, the loopback port and a clean stop.

## Known gaps

- Results are not compared with physical hardware or a reference circuit simulator.
- Only Chromium is tested.
- The static build is tested on a local file server, not on Netlify.
- External webhook providers are tested through an intercepted response, not real accounts.
- The compiler sandbox and the container have no independent review.
- The container is tested on macOS with ARM. The x86 image was built and compiled a sketch under emulation. Windows is untested.
