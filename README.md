# Protoforge

A browser workbench for wiring, programming and simulating Arduino circuits. Place parts, connect them, write a sketch and run the compiled firmware against your own wiring, without hardware.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/workbench-dark.png">
  <img alt="The Protoforge workbench running the RGB mixer example: an Arduino Uno wired to a potentiometer, three resistors and a lit RGB LED, with the parts library on the left, the sketch on the right and the GPIO log below" src="docs/images/workbench-light.png">
</picture>

- Runs real AVR machine code for the Uno R3, Uno Mini, Uno WiFi and Nano through [AVR8js](https://github.com/wokwi/avr8js).
- Solves the circuit you drew: LEDs, resistors, sensors, motors, relays, breadboards and meters.
- Edits and compiles sketches with several files, with syntax highlighting.
- Offers manual GPIO for ESP32, ESP32-C3 and ESP8266 boards. ESP firmware does not run yet.
- Records inputs on a virtual clock and replays them exactly.
- Includes example circuits, beginner IoT projects, and light and dark themes.

> [!WARNING]
> The compiler is for trusted sketches on your own machine. Do not expose the server to a network. See [SECURITY.md](SECURITY.md).

## Quick start

```sh
git clone https://github.com/DushanSenadheera/protoforge.git
cd protoforge
```

Then choose one way to run it. Both serve the editor at <http://127.0.0.1:4174/>. Use that address, not `localhost`.

### With Docker

This needs Docker with Compose, and nothing else. It is tested on macOS. Linux and Windows should work but have not been tried yet.

```sh
docker compose up --build --detach --wait
```

Stop it with `docker compose down`. The [Docker guide](docs/guides/docker.md) covers ports, updates and isolation.

### With Node

This needs Node 24.15 or later. Compiling sketches also needs macOS on Apple silicon with Rosetta.

```sh
npm ci --ignore-scripts
npm run setup      # downloads Arduino CLI and the AVR core into .tools/
npm run build
npm start
```

Set `PORT` to use another port.

### First steps

The first visit opens a blinking LED circuit. Press **Run simulation**, or open **RGB mixer example** from the Components panel and drag the dial. The [user guide](docs/guides/user-guide.md) covers the workspace, example projects and the virtual Wi-Fi gateway.

## Host the editor

The editor and simulator can be published as a static site. [netlify.toml](netlify.toml) holds the settings for Netlify, so importing the repository there is enough. Visitors can wire circuits, run the examples and load HEX files. They cannot compile sketches, because the compiler stays on your own machine.

Read the [Netlify guide](docs/guides/netlify.md) before publishing. It covers the steps, limits and a license review.

## Repository layout

| Path                                     | Contents                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| [packages/core](packages/core)           | Boards, device models and the circuit solver. No browser or Node APIs. |
| [packages/simulator](packages/simulator) | AVR emulator adapter, run session and web worker.                      |
| [packages/workspace](packages/workspace) | Project file format, part catalog and example circuits.                |
| [apps/web](apps/web)                     | React editor.                                                          |
| [apps/server](apps/server)               | Local server and sandboxed sketch compiler.                            |
| [examples](examples)                     | Arduino sketches bundled with the editor.                              |
| [tests](tests)                           | Unit, browser and container tests.                                     |
| [docs](docs)                             | Architecture, simulation contract and guides.                          |

## Commands

| Command                  | Purpose                                                                           |
| ------------------------ | --------------------------------------------------------------------------------- |
| `npm run check`          | Formatting, types and unit tests. Takes seconds and needs no toolchain.           |
| `npm test`               | Check, build and browser tests. Needs the Node setup above and Chromium.          |
| `npm run test:container` | Build the Docker image and test the running containers.                           |
| `npm run build:web`      | Rebuild the editor after UI or simulator changes.                                 |
| `npm run build:hosted`   | Build the static editor for [Netlify](docs/guides/netlify.md) into `dist/hosted`. |
| `npm run build:firmware` | Rebuild changed example sketches. Add `-- --force` to rebuild all.                |
| `npm run bench`          | Measure the circuit solver.                                                       |
| `npm run format`         | Format all files.                                                                 |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Common extensions have their own guides: [adding a part](docs/guides/adding-parts.md) and [adding a board](docs/guides/adding-boards.md). [Architecture](docs/architecture.md) explains the design.

## License

[Apache License 2.0](LICENSE). Copyright 2026 The Protoforge contributors. Third-party packages and the Arduino toolchain keep their own licenses, listed in the [dependency record](docs/dependencies.md).
