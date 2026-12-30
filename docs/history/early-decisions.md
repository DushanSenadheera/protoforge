# Early design decisions

Proposals and records from before the workspace restructure. File names refer to that layout. Current design: [architecture](../architecture.md).

## Data flow

    workspace commands -> versioned project -> topology builder -> netlist
    source + build profile -> isolated compiler -> validated flash + manifest
    netlist + flash + ordered stimuli -> worker coordinator
      -> MCU adapter <-> coordinator <-> DC solver + part models
      -> cycle-stamped deltas -> view store -> renderer and instruments

The workspace owns edits and history. A pure topology builder resolves terminal IDs and internal conductors. The emulator knows registers and cycles. Models contribute terminals, equations and state transitions. The solver knows electrical primitives. Only the coordinator sequences these layers. The renderer consumes immutable projections and emits edit intents. Neither a part nor a view may call a peer directly.

A project carries schema version, board profile, model versions, instances (stable ID, type, parameters, world position, quarter turns), wires (ID, two instance/pin references, optional bends), source files and optional stimulus log. Camera preferences are separate from simulation identity. Validate IDs, bounds, references, sizes and versions before atomic replacement. Migrate known older formats on a copy. Reject unknown models with actionable diagnostics. Rebuild derived nets and artifacts. Editing source marks the build stale. Electrical edits stop the run and require restart. Moving and routing preserve the run.

Worker commands include load, run, pause, step, reset, input and dispose. Every message carries run ID and sequence. Reject stale results. Acknowledge controls with effective cycle. Batch snapshots, preserve transitions in a bounded trace and report dropped samples. Reset clears pending events, peripherals and volatile state and reloads flash with a defined blank EEPROM. No bootloader or persistent EEPROM in MVP.

## Stack assessment

| Candidate                      | Decision and tradeoff                                                                                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React, strict TypeScript, Vite | Prefer a client app after the spike. Next.js adds server and hydration boundaries with little value for a browser canvas. Revisit for public content.                                                             |
| React Konva, SVG               | Compare transformed pin picking, accessibility, frame time and memory on the same scene. Start with SVG for the tiny harness. Choose canvas if measurements justify extra hit testing and accessible DOM support. |
| Zustand, Tailwind, shadcn/ui   | Optional editor conveniences after profiling updates and establishing design tokens. Keep cycle traffic outside React state.                                                                                      |
| Monaco                         | Defer until basic editing works. Check worker bundling, CSP, startup size and keyboard navigation. Compiler diagnostics remain authoritative.                                                                     |
| AVR8js, dedicated Web Worker   | Preferred MCU implementation. Verify timer interrupts, GPIO direction changes and UART against compiled sketches. Worker isolation keeps rendering responsive but adds messaging cost.                            |
| Arduino CLI, NestJS            | Prefer CLI for board recipes. Defer NestJS until job management warrants it. An API framework supplies no compiler isolation.                                                                                     |
| Vitest, Playwright             | Proposed for pure model tests and browser worker integration. Check Node support and browser binaries before pinning.                                                                                             |

## Phase 2 decision record

The editable alpha uses React and SVG. Native DOM hit testing, accessible pin targets and a common transform for the camera simplify this scale of scene. The tradeoff is DOM cost for dense breadboards. A comparative canvas benchmark remains open before a larger project target. The original loopback server stays in place and esbuild bundles the editor. Worker modules remain separate. Local React state and project snapshots are sufficient here. No server-side framework, global state library or remote compiler is required.

- ui/project.ts models file format v1, validates geometry, versions and terminals, and translates parts to the solver contract. ui/art.tsx renders original SVG components. ui/canvas.tsx owns the camera and transient gestures. ui/app.tsx owns project history, files and panels. ui/simulation.ts owns the worker lifecycle.
- Position and rotation affect rendered anchors. Changing connections, component parameters, source or firmware terminates the current worker. One worker per run and identity checks discard stale replies. Timer pacing affects wall-clock delivery only.
- npm registry releases and integrity are pinned in package-lock.json. React and React DOM 19.2.4, esbuild 0.27.3 and the React types use MIT terms. lucide-react 0.577.0 contains ISC and MIT notices. Preserve package licenses for any distribution. The bundle is local development output. Exact React peers and typings were exercised with strict TypeScript and Chromium. Prettier 3.6.2 (MIT) was used for formatting only.
