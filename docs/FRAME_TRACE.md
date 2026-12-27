# Native Swift challenge: the same work, a different interval

A receipt list becomes uneven under a different display cadence. Expected: the same work takes the same amount of time. Observed in a synthetic fixture: 12,000 μs of work can fit a 16,000 μs interval but exceed an 8,000 μs interval. Decide whether a fixed threshold or an average can explain all samples. These round integer intervals are fixture inputs, not exact durations of 60/120 Hz frames, and neither interval nor work alone establishes a real rendering deadline.

Prerequisites: Swift arrays, structs, throws, XCTest. One millisecond is 1,000 microseconds. Do not convert to rounded milliseconds before comparing.

## Predict and attempt

Before opening the reference, separate what you know (work duration and supplied comparison interval) from what you assume (actual presentation timing). Predict the 1-based positions strictly above interval for this ordered trace:

| Position | Work (μs) | Interval (μs) |
|---|---:|---:|
| 1 | 12000 | 16000 |
| 2 | 12000 | 8000 |
| 3 | 12000 | 12000 |

Hypothesis: a fixed threshold is sufficient. The smallest counterexample changes only the second interval. Write your predicted count, positions and maximum; explain whether equality crosses the threshold.

Open `swift-labs/Sources/AcademyCore/FrameTrace.swift` and run `swift test --filter FrameTraceTests` from `swift-labs`. Starter failures are intentional. Implement the function without changing the public types or tests. Reject empty input; report the first invalid 1-based position if work is negative or interval nonpositive. Preserve sample order and return the maximum work, even for an all-zero valid trace. Avoid summing or rounding. Each row is compared to its own interval. A partial report for invalid input would conceal corrupted evidence.

## Break, defend and transfer

Change only one interval in a new test so the trace contains a sample exactly one microsecond over and another exactly equal; predict the ordered result. Test an invalid interval after a valid above-interval sample and verify the entire analysis fails. If your result differs from the prediction, inspect which row crossed and revise the explanation. Record the actual XCTest output, observed positions, revised hypothesis and next test in the Performance lesson's Demonstrate section. After attempting, inspect the separate reference under `solutions/FrameTrace.swift`; run `python3 tests/check_reference.py` from the root for all references.

For an authorized physical test device, follow Apple's [app responsiveness guidance](https://developer.apple.com/documentation/xcode/improving-app-responsiveness/). Capture identical scroll workloads before and after an isolated change; record OS, device, build mode, refresh conditions, sample count and trace timestamps. The fixture's comparisons are not hitch counts or FPS; actual rendering involves multiple pipeline stages. If the trace lacks the relevant timing, share the sanitized minimal reproduction and ask for the missing instrumentation rather than guessing. A production defense should explain why one-pass exact comparisons preserve local evidence but do not quantify user-perceived hitch severity. Agree on a measured hitch threshold with the team before rollout, and roll back the isolated change if that threshold regresses under comparable workloads.
