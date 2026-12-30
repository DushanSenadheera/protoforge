# 3. Host the editor as a static site

Accepted, December 2026.

## Context

The editor and simulator run entirely in the browser. Only compiling and the test webhook need the local server, and that compiler must not be exposed to a network.

## Decision

Add a separate static build for Netlify. A build-time constant removes the compile button and the local webhook, and the editor says that compiling is unavailable. Example firmware is compiled from this repository during the build. Visitors can load their own HEX files.

## Alternatives

- **Compile in a Netlify function.** Rejected. It would be a public compiler without the isolation in [architecture](../architecture.md#compilation-boundary).
- **Detect the compiler at run time.** Adds a request and a server route, and a failed check would look like a missing feature.
- **Commit the example firmware.** Generated firmware stays out of source control.

## Consequences

The response headers exist in both `server.ts` and `netlify.toml`. A browser test compares them. Local and Docker builds are unchanged.

Publishing the site distributes example firmware that contains Arduino core code. Review the [license boundaries](../architecture.md#evidence-and-adoption-gates) first.
