# Security

## Reporting

Report vulnerabilities privately through **Security → Report a vulnerability** on the GitHub repository. Do not open a public issue.

## Supported use

Protoforge runs on your own machine for sketches you trust. The server is reachable on 127.0.0.1 only.

- `npm start` and Docker Compose enable the compiler by setting `PROTOFORGE_LOCAL_BUILD=1`. The route is disabled without it.
- Requests must come from the editor's own origin. This does not authenticate other programs on the same machine.
- With `npm start`, compilation runs in a macOS sandbox without network access, with a 15 second limit, a temporary folder, an 8 MiB limit per file and an allowlist of boards.
- In [Docker](docs/guides/docker.md), the container replaces the macOS sandbox. It has no internet access, privileges or host files, and has memory, process and CPU limits.
- The macOS sandbox has no memory, total disk or process quota and has not been audited independently.
- A content security policy allows only bundled scripts and styles.

The [static build](docs/guides/netlify.md) contains no server or compiler and can be hosted publicly after the license review in its guide.

Do not offer the compiler to other users or over a network. A hosted service needs the isolation described in [architecture](docs/architecture.md#compilation-boundary).

## Data

Projects stay in browser storage. The Wi-Fi gateway sends numeric serial readings only to the address a user enters. That address is never saved or exported.
