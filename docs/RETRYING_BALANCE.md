# Native Swift challenge: bounded read retry and cancellation

**Prerequisites:** HTTP error taxonomy, async/await, cooperative cancellation, injected BalanceTransport. The browser HTTP-recovery playground is conceptual. This challenge executes actual Swift tasks and actor-backed transport fixtures with no network or sleeps.

## Predict and reproduce

```sh
cd swift-labs
swift test --filter RetryingBalanceTransportTests
```

A synthetic read-only balance endpoint times out on its first attempt. Predict the call and delay counts for success, two timeouts, cancellation before starting, a late response after cancellation, a wait that returns despite cancellation, and HTTP 503. The starter forwards the request once and does not enforce cancellation checkpoints.

## Repair without expanding the contract

Implement `Sources/AcademyCore/RetryingBalanceTransport.swift` as a decorator around an injected read-only transport. Allow only one additional attempt, only for `URLError.timedOut`, with the exact same account ID. Wait once using the injected throwing delay. Propagate returned HTTP status/body without modification; preserve unrelated transport and wait errors. Check task cancellation before the initial request, after each transport success or failure, and before the retry following the wait. A cancelled task must not accept a late success or perform another request after it observes cancellation. A transport-supplied `URLError.cancelled` is terminal even if the Swift task itself is not cancelled.

Use the separate reference only after your attempt. The actor fixture records calls and delay count and cancels the current child task at explicit boundaries. Nine deterministic XCTest methods distinguish retries from terminal errors and late results; there is no scheduling sleep or external server. Cooperative checks are not an atomic guarantee against cancellation racing the next dispatch or a return. A production caller still owns stale-result protection and the upstream must support cancellation.

## Production transfer

This is deliberately a narrow policy for a safe read. Do not wrap a write or an upstream that already retries; nested retries amplify load. HTTP 429/503 are intentionally returned unchanged, not retried; a separate policy must honor server instructions, a total deadline, bounded jitter and an attempt budget. The wait dependency can use a cancellable clock in an app; the fixture uses a recorded call instead. No throughput, latency, live TLS or energy evidence is claimed.

Independent task: design a monotonic total deadline and deterministic clock test; decide which boundary owns status-based retries and how to avoid layered attempts. Explain why a timed-out payment POST is not proof that payment failed, and defend status reconciliation and a server idempotency contract instead of replaying with a new ID.

Primary references: [Swift concurrency – task cancellation](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/), [RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110#section-9.2.2).
