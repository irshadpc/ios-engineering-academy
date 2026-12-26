# Native Swift challenge: callback ownership and stale delivery

**Prerequisites:** ARC, escaping closures, value/reference semantics and XCTest. The browser ownership lab models retain graphs conceptually; this challenge executes actual Swift class/closure lifetimes. The existing `testOwnership` covers a simple stored closure cycle. Here a long-lived source supports multiple observers and can capture delivery before cancellation.

## Predict and reproduce

From the repository root:

```sh
cd swift-labs
swift test --filter testOwnership
swift test --filter ReceiptObservationTests
```

The starter intentionally retains observers through stored callbacks and accepts stale delivery. Draw two graphs: (1) observer owns source, source owns handler, handler owns observer; (2) source has removed a handler, but a pending delivery still owns its closure. Predict whether the weak probe becomes nil, and whether a stopped or restarted observer should receive an old event. Run the tests before changing code.

## Repair independently

Open `Sources/AcademyCore/ReceiptObservation.swift`. Keep the callback non-owning because an observer can be dismissed before the source. Preserve explicit start/stop and deinitialization cleanup, prevent duplicate subscriptions, and reject a delivery captured under a previous subscription even when the observer is still alive. A weak capture alone cannot identify a stale subscription. Do not use `unowned` where a delivery may outlive the owner. Compare with `solutions/ReceiptObservation.swift` only after attempting the exercise.

Tests use a serial synchronous source and an explicit captured-delivery closure. This deliberately separates removal from already-captured delivery without sleeps, threads, actors, real notification APIs or device behavior. Seven tests cover duplicate start, idempotent stop, deallocation with/without pending delivery, stop/restart stale delivery, and independent observers. No guarantee is made about concurrent cancellation; a production adapter needs a documented isolation boundary and delivery contract. These synthetic IDs are not actual receipt data.

## Transfer and evidence

Record weak probe and observer counts before/after the repair and the two ownership diagrams. Explain why deinit-only cancellation cannot break a strong cycle that prevents deinit, why weak capture is not a substitute for cleanup, and what a callback after a new subscription must check. Independently add a replace-source case or reentrant stop case with a deterministic test. In Xcode, reproduce a real screen dismissal using the memory graph; capture evidence from a supported device/build configuration before making a leak or performance claim. For the full reference suite use `python3 tests/check_reference.py` from the repository root; this copies solutions into a temporary package, leaving the starter unchanged.

Primary reference: [Swift Automatic Reference Counting](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/automaticreferencecounting/), [Swift closure capture lists](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/expressions/#Capture-Lists).
