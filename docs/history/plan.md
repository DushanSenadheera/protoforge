# Free-form embedded lab

**Status** Phases 1–3 implemented locally. The compiler is for trusted local use only. Hosted isolation and independent review remain open. The following baseline captures the original proposal. The inspected directory was empty, with no Git repository, manifests or existing tests. Node 26.15.1 and npm were available. Arduino CLI, avr-gcc and ngspice were absent from PATH. No toolchain compatibility or throughput has been measured.

## Product and requirements

A learner or engineer should be able to design, program, inspect and revise a supported circuit entirely from a browser without a physical board. Start blank. A sample is an editable project. Users choose placement, topology, pin assignments and sketch. Unsupported combinations should explain their limits and preserve the design.

| Capability | MVP acceptance |
| --- | --- |
| [Workspace and UI](../ui.md) | Place, move, rotate, connect, disconnect, pan, zoom and undo edits without corrupting endpoints. No fixed board area. |
| [Parts and physics](../simulation.md) | One powered Uno R3, multiple LEDs, resistors, momentary buttons, breadboards and jumpers. Evaluate declared DC networks and return button inputs to firmware. |
| [Firmware](../architecture.md) | Compile user sketch for Uno, surface errors, execute actual machine code, trace GPIO and drive external LEDs through nets. |
| Inspection | Start, pause, resume, step one instruction, reset, inspect pin state, observe timestamped serial output and diagnostics. |
| Persistence | Export and import versioned local JSON containing source and editable circuit. Reopen, rebuild and reproduce the run with recorded inputs. |
| Extension | Add a part through a definition, model, view and contract tests without changing CPU or editor logic. |

Later work includes richer virtual sensors and actuators, ADC, buses, multiple MCUs, source debugging, MQTT, HTTP and cloud projects. Live I/O needs opt-in permissions, a restricted broker, secret isolation and recorded responses for replay. No claim of full electrical accuracy or hardware safety.

## Decision and delivery sequence

**Feasible for a bounded model.** The important unknowns are peripheral fidelity, repeatable browser throughput and compatibility between compiler output and emulator. A hosted compiler adds a separate isolation and operating-cost decision. Prove the chain before investing in a canvas.

1. **Requested approval covers only the engineering spike.** Establish a minimal strict TypeScript test workspace and version/license inventory. Pin a supported Node version, browser, AVR8js, Arduino CLI, Uno core and compiler. Compile a repository-owned sketch locally, validate flash, run CPU, timer and GPIO in a worker using a minimal browser harness. Feed a data-defined circuit into a small DC evaluator. Display LED state and cycle trace. Run the positive, rewiring, failure and replay checks in [testing](../testing.md). Deliver reproducible commands, build manifest, measurements and a proceed/revise recommendation. No arbitrary uploads, public endpoint or product shell.
2. **Editable alpha.** After reviewing measurements, implement project schema, registry, workspace commands, renderer, local save/load, editor and diagnostics. Support a locally built artifact. Verify arbitrary wiring and round trips.
3. **Interactive MVP.** Complete button, breadboard, input feedback, serial and controls. Integrate isolated compilation for user sketches after security review. Pass browser and isolation tests before external access.
4. **Scale and fidelity.** Profile large designs, evaluate solvers against reference circuits, expand peripherals and publish a model author guide. Gate network integrations on replay and permissions tests.

If worker throughput misses target, retain cycle correctness and expose slower playback while profiling. If isolation is unavailable, keep compilation limited to trusted fixtures during development. If model coverage is insufficient, revise the advertised scope or solver before expanding the library.
