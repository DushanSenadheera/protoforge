# 1. Split the repository into workspace packages

Accepted, December 2026.

## Context

Source, tests, server and build scripts shared the root folder. The editor was one 1,300 line component. Adding a part meant editing about eight lists in different files. Tests ran against compiled output and only in a browser.

## Decision

- Use npm workspaces: `core`, `simulator` and `workspace` packages, plus `web` and `server` apps. Packages are private and are consumed as TypeScript source.
- Run server, scripts and tests directly in Node through its built-in type stripping. Bundle the editor and the worker with esbuild.
- Check each package with only the platform types it may use, so browser or Node APIs in `core` fail to compile.
- Describe parts and boards in tables typed by kind, so a missing entry is a compile error.

## Alternatives

- **Vite, Turborepo or Nx.** These would add many transitive packages. The web build takes under a second without them.
- **Vitest.** Node's test runner covers current needs without a dependency.
- **ESLint.** Deferred. Compiler checks, Prettier and the import test cover the rules in use. Revisit with more contributors.
- **Published packages with build output.** No consumer exists outside this repository.

## Consequences

Node 24.15 or later is required. Only erasable TypeScript syntax is allowed. No enums or parameter properties.

The solver now keeps up to 256 electrical states per run. Anything that can change between calls must be part of its cache key. A unit test compares a reused solver with a fresh one after each kind of change.

## Verification

The old and new implementations were compared before the old one was removed. 24,000 randomized solver steps gave identical results or identical errors. All 14 bundled example runs, with recorded inputs, published identical messages in both paced and unpaced mode.

Measured on the maintainer's Mac with Node 24.15.0: a repeated state in the RGB mixer circuit went from 32 µs to 0.9 µs. A state seen for the first time gains much less. Main thread load while running the RGB mixer went from 23% to 15%, and from 25% to 17% for the joystick servo.
