# Changelog

## Unreleased

### Added

- Static build of the editor for Netlify, without the compiler. See the [guide](docs/guides/netlify.md).
- Docker setup that runs the editor and compiler in containers. See the [guide](docs/guides/docker.md).
- Syntax highlighting in the sketch editor.
- Dark theme with a toggle in the top bar. It follows the system setting until you choose.
- Screenshots in the README and user guide.
- GitHub link in the top bar.
- Apache License 2.0.
- Uno Mini, Uno WiFi and Nano boards with compiled firmware.
- ESP32, ESP32-C3 and ESP8266 boards with manual GPIO.
- Unit tests for the solver, devices, run session, project format and package boundaries.
- `npm run setup`, `npm run check` and `npm run bench`.

### Security

- The server sends a content security policy. Inline scripts and styles moved to files.
- The compiler sandbox limits each file to 8 MiB and no longer allows Mach service lookup.
- esbuild 0.28.2 clears a low severity advisory. CI actions are pinned to commits.

### Changed

- The project is now called Protoforge, previously Pinfield. Saved browser projects still open. The webhook command header is `X-Protoforge-Command`.
- The repository is an npm workspace with `packages/` and `apps/`. See [decision 1](docs/decisions/0001-workspace-packages.md).
- The solver merges permanent wiring once per run and reuses repeated states. Results are unchanged.
- The editor redraws only parts whose displayed values change.
- Unchanged example sketches are not recompiled.
- The server serves a fixed list of built files and no longer exposes `node_modules`.
- Tool and build paths no longer depend on the folder location or working directory.
- Example buttons also open the code pane when there is room for it.
