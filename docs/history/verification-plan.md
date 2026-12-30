# Original verification plan

Written before and during the first phases. Suite names refer to the old layout. Current tests: [testing](../testing.md).

## First milestone experiment

Use a trusted Uno sketch that configures D7 as output and alternates HIGH and LOW with 500 ms Arduino delay calls. Compile from source on a clean pinned toolchain. Store build metadata and trace with test results. No prerecorded transitions in the integration path.

| Check                                                                 | Expected observation                                                                                                                            |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Wire D7 through 330 Ω and red LED A to K to GND                       | HIGH yields 3 / 340 A, approximately 8.82 mA, LOW yields zero. Browser indicator agrees with solved current.                                    |
| Observe ten consecutive complete half periods                         | Each near 8 million cycles within proposed 1% tolerance. Exclude startup. Investigate violations against timer and compiled instruction traces. |
| Change only sketch to D8                                              | D7 no longer drives the LED. Rewire to D8 and recover blinking across a different AVR port.                                                     |
| Reverse diode, remove jumper, change to 1 kΩ                          | Independently verify zero, zero and approximately 2.97 mA on HIGH. Test a sinking output from 5 V as well.                                      |
| Syntax error, corrupt HEX, conflicting outputs, unsupported branch    | Each reports its own failure. No previous successful LED animation continues.                                                                   |
| Replay three times with different worker batch sizes and render rates | Exact cycle, pin and LED transition sequences match. Pause and resume preserve results.                                                         |

Measure compile latency, simulated cycles per wall second, peak memory and pause acknowledgement on a named machine and browser. Proposed usability goals are 1× playback for this circuit and p95 pause under 100 ms across 30 requests. Report slower results honestly. Require functional checks to pass before expanding scope. Archive commands, versions, traces and known gaps. No measurements exist yet.

## Subsequent test layers

- **Unit and property tests** cover net merging and splitting, permutation invariance, breadboard isolation, orientation-independent pin identity, current conservation, thresholds, convergence failure and schema migrations.
- **Real integration tests** run INPUT_PULLUP with a button to GND and verify released HIGH, pressed LOW and serial bytes with timestamps. Compare GPIO and UART against independent hardware traces when available. Mark unverified peripherals explicitly.
- **Browser tests** start blank, place parts, pan, zoom, rotate, wire, compile, pause, inspect, edit and reopen exported projects. Verify keyboard flows, reduced motion, stale worker rejection and cleanup after reset.
- **Compiler isolation tests** verify denied network and host access, bounded resources, job separation, cancellation and cleanup. Require independent review before public deployment.
- **CI** separates fast deterministic checks from pinned real-toolchain browser tests. Missing tools must appear as blocked checks. Test doubles belong only in isolated tests. Gate release on both suites and the dependency review.

## Phase 2 verification

Run npm test on the configured Apple silicon host. The original suite loads bench.html. The workspace suite opens the root page in an isolated Chromium context, runs the example, starts blank, drags in three parts, wires pins with a bend, and checks firmware-driven current. It also checks connected movement, zoom, pan, rotation, deletion, undo, redo, JSON export/import, reload, invalid project rejection, stale source prevention and HEX import. Desktop and narrow viewport screenshots are written under build. Touch input, other browser engines and large-project performance remain unverified.

## Phase 3 verification

The previous unsupported-branch assertion now verifies a correct solution for a dangling branch. phase3.test.mjs covers dividers, shared and independent branches, LED series drops, polarity and floating behavior, pull-up feedback, button closure and drive contention. It checks local request rejection, cancellation, oversize input, compiler diagnostics, and a successful edited sketch. Chromium checks both LEDs, serial messages, stepping, pin voltage and exact displayed serial trace replay, including after reload. The example uses a changed serial string to distinguish the compiled code from the fixture. Run npm test for all three suites. Physical hardware correlation, unrestricted sketch safety, cross-platform isolation, maximum circuit size and analog behavior remain unverified.

## Expanded item library

library.test.mjs checks sensor divider response, switch routing, diode direction, RGB channel currents and floating meter behavior. Chromium tests category filtering, placement and reload of all nine additions, then runs the compiled analog dial sketch to compare displayed voltage with ADC readings at three positions and repeat the serial trace after reload. npm test includes this suite.

## Device controls and instrumentation

devices.test.mjs runs the compiled RGB mixer, inspects PWM current ranges, drags the dial, resets the board and confirms its D13 indicator. A separate project with empty firmware exercises direct slide switching, breadboard continuity, pin voltage, resistor current and dissipation, light and temperature controls and persisted jumper bends and colors. A 100 Ω replacement verifies that peak warnings catch PWM pulses. npm test runs all five suites. Measurements are compared to the declared electrical model. Physical device correlation and the full range of AVR timer modes remain unverified.

## Motion and instrumentation tests

The sixth suite, expansion.test.mjs, checks the ten added items, switch thresholds, divider response, segment isolation, floating probe, joystick switch and motor reversal. Chromium exercises the compiled joystick servo example, verifies movement and return to center, and checks the relay motor circuit and 99.80 mA reading. The measurements validate the specified models, without hardware calibration.

## Beginner IoT

Run `npm test` to build all six starter sketches with Arduino CLI and include `iot.test.mjs`. It checks missing supply connections, analog scaling, trigger rejection and timed echo length. Chromium loads each editable project, runs the firmware and changes the first sensor. Assertions cover serial readings before and after the change and the resulting actuator indicators. Audible output requires a manual check with Enable sound, then pause or mute.

## Multi-file sketches

The phase 3 suite tests rejected paths and a real nested header and implementation compiled through the loopback route. It checks serial output after reload, stale firmware after a header edit, recursive deletion and undo. The modular blink example must compile and drive the wired LED high and low.

## Wi-Fi gateway

The IoT suite runs compiled station firmware, rejects insecure destinations, posts a reading to the real loopback server and checks the acknowledgment through USART and the lamp. A Playwright interception at cloud.invalid supplies the HTTPS response and binary command. Replay must reproduce the UART output with no additional requests. The webhook URL must be absent from local storage. External provider compatibility depends on CORS and the JSON contract and is not tested with real credentials.

## Board selection

The boards.test.mjs suite switches the original blink circuit between AVR models, compiles sketches with board macro assertions and checks LED state. A wired Nano A7 must read the 5 V rail through analogRead. Each ESP profile runs the manual GPIO example, verifies IO4 high at 3.30 V, switches the LED off and replays inputs. No ESP firmware is involved.
