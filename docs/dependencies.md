# Dependency record

Versions are exact in each `package.json`. The lockfile pins registry provenance and integrity.

| Package                                     | Version          | License               | Use                                          |
| ------------------------------------------- | ---------------- | --------------------- | -------------------------------------------- |
| avr8js                                      | 0.21.0           | MIT                   | AVR emulator                                 |
| react, react-dom                            | 19.2.4           | MIT                   | Editor. Brings scheduler (MIT).              |
| lucide-react                                | 0.577.0          | ISC, with MIT notices | Icons                                        |
| esbuild                                     | 0.28.2           | MIT                   | Bundling                                     |
| typescript                                  | 5.9.3            | Apache-2.0            | Type checking                                |
| playwright-core                             | 1.55.0           | Apache-2.0            | Browser tests                                |
| prettier                                    | 3.6.2            | MIT                   | Formatting. No dependencies.                 |
| @types/node, @types/react, @types/react-dom | see package.json | MIT                   | Types. Bring undici-types and csstype (MIT). |

esbuild was raised from 0.27.3 to 0.28.2 to clear [GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr), a low severity advisory for its development server on Windows. This project never used that server. `npm audit` reported no vulnerabilities on 2026-12-30.

CI actions are pinned to commit hashes, with the release in a comment.

## Arduino toolchain

`npm run setup` installs Arduino CLI 1.2.2 (GPL-3.0) after checking it against the [release checksums](https://github.com/arduino/arduino-cli/releases/download/v1.2.2/1.2.2-checksums.txt). It then installs Arduino AVR Boards 1.8.6 with avr-gcc 7.3.0-atmel3.6.1-arduino7. The tools and generated firmware stay out of source control. Review the [license boundaries](architecture.md#evidence-and-adoption-gates) before distributing either.

## Container

The [Dockerfile](../Dockerfile) uses `node:24.15.0-bookworm-slim`, pinned by digest: Node (MIT) on Debian 12 (various licenses, listed in `/usr/share/doc`). The Linux Arduino CLI archives are checked against the same release checksums. Update the digest together with `.nvmrc`. Curl and CA certificates are used only while building. Do not publish the image before the license review above.

## Browser

Tests use `CHROME_BIN` if set, then a cached Chromium headless shell revision 1181 (139.0.7258.5), then the revision that playwright-core 1.55.0 expects.
