# Phase 1 results

Recorded before the workspace restructure. File names refer to that layout.

## Historical Phase 1 results and decision

[Recorded trace and build manifest](phase1-trace.json) from npm test on Apple M4 Pro, Node 24.15.0 and Chromium 139.0.7258.5. Fresh measurements appear in build/report.json. Artifact and source digests are SHA-256. The two compilations took 401 and 410 ms with cached builds. These figures exclude initial toolchain setup.

Three 84 million cycle runs took 680, 693 and 663 ms including worker startup, about 7.6–7.9× real time. Batches were 50,000, 12,345 and 200,000 cycles with display sampling disabled, at 15 Hz and at 60 Hz respectively. All transitions matched exactly. Ten half periods were within 1% of 8 million cycles. Pause acknowledgement p95 was 0.8 ms across 30 requests. Peak sampled sum of browser process RSS was 312 MiB at 100 ms intervals. This includes browser overhead and can double-count shared pages.

The suite also checks negative compilation, corrupt HEX, reversal, disconnection, pin remapping, sinking, 1 kΩ resistance, shorts, unsupported branching and final browser indicator state.

**Recommendation** Proceed to the editable alpha after review. Retain the worker boundary and validate more peripheral behavior before widening hardware claims. This experiment covers one series LED path, ideal output levels and Timer0. Inputs including pull-ups are treated as undriven here. There is no input feedback, arbitrary branched solver, UART, hardware comparison, user sketch service or long-running trace storage. One worker per run isolates messages. The fixture selector belongs solely to this test harness.
