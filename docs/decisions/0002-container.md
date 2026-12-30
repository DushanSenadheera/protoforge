# 2. Run the compiler in a container

Accepted, December 2026.

## Context

The compiler relied on the macOS `sandbox-exec`, so only Macs with Apple silicon could compile sketches. Other platforms need equivalent isolation: no network, no host files, limited writes and limited resources.

## Decision

Offer a Docker setup for local use. In it, the container is the sandbox. The image sets `PROTOFORGE_CONTAINER=1`, and only then does the server skip `sandbox-exec` on Linux. Linux outside the container still refuses to compile.

Compose supplies the limits and enables the compiler. The app is on an internal network. A small forwarder publishes the port on loopback.

## Alternatives

- **One container on a bridge without masquerading.** Tested and rejected. Docker Desktop still gave the container internet access.
- **bubblewrap or `unshare` for each job.** Needs capabilities or a looser seccomp profile, which weakens the container.
- **An image without the compiler.** Simple, but users could not run their own sketches.
- **Alpine or distroless base.** The Arduino tools need glibc and a shell.

## Consequences

The limits apply to the container, not to each job. One build runs at a time. Unlike on macOS, a sketch can include readable files from the container, which hold no user data. The setup is not meant for hosting. That still needs the isolated build service in [architecture](../architecture.md#compilation-boundary).

## Verification

`npm run test:container` checks compilation for each AVR board, the file size limit, cleanup, cancellation, privileges, blocked internet access, the loopback port and a clean stop. On 2026-12-30 all 13 example images built in the ARM container matched the macOS builds byte for byte.
