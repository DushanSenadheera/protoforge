# Engineering agreement

Read [architecture](docs/architecture.md), [simulation contract](docs/simulation.md) and [testing](docs/testing.md) before changing behavior. [CONTRIBUTING](CONTRIBUTING.md) covers workflow and [README](README.md) covers setup. Hosted compilation remains separate work. Records in docs/history describe earlier phases.

- Preserve arbitrary composition within declared capabilities. Examples and test fixtures may choose pins and circuits. Runtime logic must derive connectivity from the project.
- Use strict TypeScript, small typed interfaces and explicit dependencies. Keep domain packages free of React, canvas, worker globals, CLI and framework imports. Isolate vendor APIs in adapters. Keep the import rules in tests/unit/architecture.test.ts.
- Keep visual geometry separate from electrical identity. Version persisted formats and model behavior. Document migrations and unsupported cases.
- Use virtual cycles for all simulated events. Record external stimuli and stable ordering. Never infer electrical state from animation or wall time.
- Use a validated emulator. Identify compiled firmware, approximations, unsupported behavior and test doubles explicitly. Never silently substitute a mock after a failure.
- Treat source, artifacts and project files as untrusted. Keep secrets, network and host files outside compilation. Never expose an unrestricted compiler endpoint.
- Before adoption, record exact dependency versions, provenance, license obligations, transitive dependencies and compatibility evidence. Record substantial design changes with tradeoffs and tests.
- Add deterministic unit tests and real integration coverage for changes. Run relevant checks and report commands, results and gaps. Run npm run check while working and npm test before finishing.
- Keep changes scoped. Do not publish, send project data externally or change the deployment model without authorization.
