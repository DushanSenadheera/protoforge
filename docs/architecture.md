# Architecture

## Packages

    core  <-  simulator  <-  web (types and worker entry)
    core  <-  workspace  <-  web
    core  <-  server

| Unit                                   | Responsibility                                                   | May import          |
| -------------------------------------- | ---------------------------------------------------------------- | ------------------- |
| [core](../packages/core/src)           | Boards, device models, circuit solver, HEX and sketch validation | Nothing             |
| [simulator](../packages/simulator/src) | AVR8js adapter, manual GPIO machine, run session, worker         | core, avr8js        |
| [workspace](../packages/workspace/src) | Project file format, part catalog, geometry, examples            | core                |
| [web](../apps/web/src)                 | Editor, instruments, Wi-Fi gateway                               | all packages, React |
| [server](../apps/server/src)           | Static files, compiler and telemetry routes                      | core, Node          |

A [unit test](../tests/unit/architecture.test.ts) enforces imports. Each package is type-checked with only the platform types it may use. The reasons are in [decision 1](decisions/0001-workspace-packages.md).

## Data flow

    edits -> project -> circuit() -> netlist ------------+
    sketch -> compiler -> validated HEX -----------------+-> session in worker
    recorded inputs -------------------------------------+      |
                                                                v
              editor <- reducer <- cycle-stamped messages <- Machine <-> solver

1. [useWorkbench](../apps/web/src/workbench/useWorkbench.ts) owns the project, history, selection and builds. Every edit passes `validate`. Electrical edits end the run. Moving and routing do not.
2. [circuit()](../packages/workspace/src/project.ts) turns a project into a netlist without positions.
3. A [session](../packages/simulator/src/session.ts) runs one netlist and firmware image. It advances a [Machine](../packages/simulator/src/machine.ts), solves the circuit after each pin change and feeds the result back to inputs. Every run gets a new worker, and replies from old workers are ignored.
4. The [message protocol](../packages/simulator/src/protocol.ts) is typed on both sides. A pure [reducer](../apps/web/src/simulation/state.ts) turns messages into what the editor shows. It never decides electrical state.

## Extension points

| To add       | Change                                                                                                                                                           | Guide                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Part         | Model, catalog entry, artwork                                                                                                                                    | [Adding a part](guides/adding-parts.md)                         |
| Board        | Board profile, catalog entry, artwork                                                                                                                            | [Adding a board](guides/adding-boards.md)                       |
| Processor    | `Machine` implementation                                                                                                                                         | [Adding a board](guides/adding-boards.md#a-different-processor) |
| Example      | Folder in `examples/`, project in [examples.ts](../packages/workspace/src/examples.ts), button in [workbench/examples.ts](../apps/web/src/workbench/examples.ts) |                                                                 |
| Monitor tab  | Entry in `monitors` in [Console.tsx](../apps/web/src/panels/Console.tsx)                                                                                         |                                                                 |
| Server route | Handler registered in [server.ts](../apps/server/src/server.ts)                                                                                                  |                                                                 |

Parts, boards and artwork are tables typed by kind, so TypeScript reports a missing entry.

## Performance

- **Solver.** `createSolver` merges permanent wiring once per run and keeps up to 256 solved states. PWM alternates between a few states, so most changes are lookups. Everything that can change during a run must be in the cache key.
- **Editor.** Part artwork redraws only when a displayed value changes. Terminals redraw on edits and hovering, not on simulation updates.
- **Builds.** An example sketch is recompiled only if its source or the toolchain changed.

Measure with `npm run bench` before and after changing the solver.

## Project files

A project holds its version, parts, wires, sketch source, firmware and optional recorded inputs. Version 2 adds source files. [validate](../packages/workspace/src/project.ts) checks all imported and stored data. Unknown versions, kinds and terminals are rejected.

## Local compiler

The development server binds to 127.0.0.1. Inside the container it binds to all interfaces, and Compose publishes it on 127.0.0.1. npm start sets PROTOFORGE_LOCAL_BUILD=1. The route is disabled without this flag. Only an explicit editor action sends sketch text. The server checks the loopback Host, same origin, method, content type, custom header and length. One active compile is permitted. The editor can supply validated relative sketch paths. The board comes from an allowlist. Compiler options and command are fixed. Package installation is disabled.

[compiler.ts](../apps/server/src/compiler.ts) launches the existing CLI through macOS sandbox-exec with fixed arguments, a minimal environment, read access to the toolchain and selected system resources, and a fresh temporary job directory for writes. The deny-default profile grants no network operations or Mach service lookup. A fixed `/bin/sh` wrapper sets the file size limit and passes all arguments separately. No fallback runs outside that profile. Source is limited to 64 KiB, logs to approximately 32 KiB and runtime to 15 seconds. Cancellation terminates the process group. Job files are removed in a finally block. The server validates application HEX before returning it.

**Container** On Linux the server compiles only inside the [Docker setup](guides/docker.md), where the container replaces sandbox-exec. [compose.yaml](../compose.yaml) sets its limits. The same request checks apply. See [decision 2](decisions/0002-container.md).

**Trust boundary** Only compile trusted local sketches. The profile permits file metadata access but no Mach service lookup. Each file is limited to 8 MiB. No per-job memory, total disk or process-count quota, authentication or independent sandbox audit is in place. Origin checks do not authenticate other local processes. A hosted deployment requires the isolated build service and review specified above.

## Content policy

[server.ts](../apps/server/src/server.ts) sends a content security policy with every response. Scripts, styles and workers must be files from the build, so pages cannot contain inline code. Add new files to the list in [static-route.ts](../apps/server/src/static-route.ts). Connections to any HTTPS host stay allowed, because the user chooses the webhook.

## Static hosting

`npm run build:hosted` builds the editor with `PROTOFORGE_HOSTED` set to true and writes it to `dist/hosted`. That build has no compile button and no local test webhook, because no server is behind it. [netlify.toml](../netlify.toml) repeats the response headers from `server.ts`. See [decision 3](decisions/0003-static-hosting.md).

## Compilation boundary

Use Arduino CLI with fixed arduino:avr:uno profile, pinned offline core and toolchain. Begin with one .ino file and bundled core only. Return diagnostics, application Intel HEX without bootloader, source digest, artifact digest, flags and tool versions. Validate checksums, record types, addresses, overlaps, EOF and application range before little-endian flash loading. Preserve ELF privately only if needed for later source mapping. A failed or stale build cannot start.

For hosted use, a thin API validates requests and queues disposable isolated jobs. Accept source content only, fixed filenames and arguments, no shell interpolation or package installation. Deny network, credentials, host mounts and privileged access. Use immutable toolchains, private temporary storage, CPU, memory, process, output and time caps, cancellation, cleanup and tenant quotas. Redact paths and omit source from logs. Review isolation independently before accepting untrusted input.

## Multi-file projects

Single-file projects retain schema 1 and the original plain-text compile request. Adding entries switches the project to schema 2. The source field holds sketch.ino. The files array contains relative paths and text, including explicit empty folders with a trailing slash. Removing all entries returns to schema 1. Older clients reject schema 2. Firmware readiness compares the complete source and path snapshot with the last successful build or explicit HEX import.

The tree request carries JSON in a text body marked by X-Protoforge-Tree version 2. Shared validation checks the entry count, path segments, extensions, case-insensitive uniqueness and parent directories before writing. The compiler creates files exclusively inside a fresh sketch directory. Arduino CLI owns preprocessing, compilation and linking. Nested code lives in src/ to match Arduino recursive compilation. The 64 KiB total counts UTF-8 source bytes separately from the bounded transport envelope.

## Serial Wi-Fi gateway

The browser owns a user-authorized connection for one live simulation. Only the user selects the destination. The compiler and emulator have no network transport responsibilities. The local server accepts small, same-origin numeric test payloads and never proxies requests. External HTTPS delivery uses browser fetch with omitted credentials, no referrer and redirect rejection. The connection has one in-flight request, bounded line length and bounded pending values. Pause, reset, project changes that reset the worker, and replay close the link. No destination or response body enters the saved project.

The gateway uses the Uno USART adapter as its attachment point. Radio association is virtual. The browser samples serial telemetry on wall time. External replies are nondeterministic inputs, recorded as restricted status lines at worker cycles. Replaying these entries uses the AVR USART character timing and skips live transport. The optional reply event extends the existing input log. Earlier clients cannot replay projects with these events. The 4096-input recording cap still applies. Only explicit connection enables transmission. No hosted broker is involved.

## Board profiles

Project versions 1 and 2 retain the internal controller ID `uno` so existing wires and examples remain valid. The component kind identifies the model. Older editors reject unfamiliar board kinds. The build route maps the board header to a fixed target in packages/core/src/boards.ts. Unsupported targets fail before launching the compiler. Swapping profiles clears firmware and recorded inputs. AVR profiles use the installed Arduino AVR Boards 1.8.6 definitions and AVR8js. The Nano limits application images to 30720 bytes and adds two ADC channels. Uno variants allow 32256 bytes.

ESP circuits use the passive clock with ideal 5 V, 3.3 V and ground rails. Manual GPIO drives enter the ordered stimulus log. Inputs are high impedance. The UI warns about readings above modeled input ranges. Flash pins, boot straps, USB peripherals, RF, CPU and native ESP firmware behavior are outside this model. Layouts are schematic. Sources for logical pin selection include the [DevKitC V4 headers](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html), [C3 DevKitM headers](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c3/esp32-c3-devkitm-1/user_guide.html), [D1 mini specifications](https://www.wemos.cc/en/latest/d1/d1_mini.html) and [D1 mini variant mapping](https://github.com/esp8266/Arduino/blob/master/variants/d1_mini/pins_arduino.h).

## Evidence and adoption gates

[Uno specifications](https://docs.arduino.cc/hardware/uno-rev3/) and [standard pin definitions](https://github.com/arduino/ArduinoCore-avr/blob/master/variants/standard/pins_arduino.h) establish the target. [AVR8js](https://github.com/wokwi/avr8js) targets ATmega328P and declares MIT. Preserve notices. [Arduino CLI](https://github.com/arduino/arduino-cli) declares GPL-3.0. [Arduino.h](https://github.com/arduino/ArduinoCore-avr/blob/master/cores/arduino/Arduino.h) declares LGPL-2.1-or-later. This file-level check does not cover the entire core or generated binaries. Review compiler, runtime, bundled libraries, notices and source/relinking obligations separately for hosted operation, distributed images and downloadable firmware.

No package is adopted. Before installation for use, review exact release manifests and license files, record SPDX identifiers and unresolved terms, verify Node engines, peer ranges, browser module loading and worker bundling. Lock reviewed versions and repeat on upgrades. Block release on unresolved distribution terms.
