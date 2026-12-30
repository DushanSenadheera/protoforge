# Contributing

## Set up

Follow the [quick start](README.md#quick-start). `npm run check` works on any platform without the Arduino toolchain. The full `npm test` needs macOS, because the compiler sandbox uses `sandbox-exec`. If you change the server, the compiler or the Docker files, also run `npm run test:container`.

## Make a change

1. Read the [architecture](docs/architecture.md). For anything that changes a reading, also read the [simulation contract](docs/simulation.md).
2. Keep the change to one purpose.
3. Add tests. Put logic in `tests/unit` and user-visible flows in `tests/e2e`.
4. For visual changes, check the light and dark [themes](docs/ui.md#themes).
5. Run `npm run format` and `npm test`.
6. Describe behavior changes in [CHANGELOG.md](CHANGELOG.md).

## Rules that reviews check

- **Dependencies point one way.** `core` ← `simulator` and `workspace` ← `apps`. A [unit test](tests/unit/architecture.test.ts) enforces the allowed imports.
- **Simulation is deterministic.** Use virtual cycles, never wall time. Batch size must not affect results.
- **Geometry is not electrical.** Positions, crossings and overlaps never connect anything.
- **Limits are stated.** Report unsupported behavior. Never substitute a fake result.
- **Input is untrusted.** Validate project files, HEX and requests before use.
- **Saved projects keep opening.** Terminal names, part kinds and part IDs are part of the file format. Changing one needs a migration.

## Dependencies

Pin exact versions. In the pull request, state the license, transitive packages and why existing code is not enough. Update the [dependency record](docs/dependencies.md).

## License of contributions

Contributions are accepted under the [Apache License 2.0](LICENSE), as described in its section 5. Only submit work you have the right to license.
