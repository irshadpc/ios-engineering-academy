# Native exercise: restart-safe synthetic outbox

This is a portable Swift 6 actor and Foundation file exercise, distinct from the browser's conceptual crash lab. It is deliberately not a production database, offline payment protocol, or proof of device/power-loss durability.

## Attempt first

From the repository root:

```sh
cd swift-labs
swift test --filter PersistedOutboxTests
```

Read the existing tests and implement the two TODO methods in `Sources/AcademyCore/PersistedOutbox.swift`. The starter builds, but the transition assertions intentionally fail. Do not overwrite the starter with the reference until you have attempted it. The file is a synthetic snapshot in an application-owned directory; the caller must use one live writer per path.

1. Validate a nonblank stable ID; an existing ID with the same payload is a no-op even if confirmed. A different payload is a conflict.
2. Make a candidate copy of the records and persist the candidate before publishing it to actor memory. The supplied helper encodes a versioned snapshot and uses Foundation atomic file replacement.
3. A validated receipt can confirm only its matching ID and payload. Retain the confirmed record to prevent reviving that identity. Unknown receipt and conflicting receipt are errors; repeated identical receipts are no-ops.
4. Reopen a new actor at the same path after the old writer's lifetime. Confirm that pending identities survived; acknowledge one without losing the other.
5. Inspect behavior on an unavailable parent directory, invalid JSON, unknown schema version and duplicate IDs. Corrupt data must not silently become an empty queue.

## What evidence means

Capture your filtered XCTest output and an explanation of where a crash between remote commit and local receipt leaves the system. The restart test uses real file I/O and sequential writer lifetimes; its server is a local dictionary fixture, not HTTP. It is not a process-kill or power-loss test. No network, credentials or actual payment data.

When ready to compare your work run `python3 tests/check_reference.py` from the root; it copies reference files into a temporary package and never overwrites the learner's starter. The separate reference lives under `solutions/`.

## Limits and production extension

Foundation's atomic write replaces the target after writing an auxiliary file; this is not a guarantee of fsync, power-loss survival or coordination between multiple writers. The actor serializes only its own instance. A production app needs a database transaction spanning business state and outbox, explicit durability and protection policy, multi-process coordination if relevant, receipt validation, server idempotency scoped to payload/key lifetime, retention policy, and recovery tests with actual process termination. Never infer payment failure from missing local state. References: [Apple Foundation atomic write](https://developer.apple.com/documentation/foundation/nsdata/writingoptions/atomic), [SQLite atomic commit](https://www.sqlite.org/atomiccommit.html).
