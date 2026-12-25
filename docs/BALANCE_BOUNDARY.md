# Swift exercise · Balance boundary

**Goal:** use the same application use case with an in-memory fixture or an adapter that maps a synthetic HTTP contract. This is runnable Swift and deterministic fake transport testing, not a live HTTP service, actual authorization, or a device integration test.

## Attempt
1. From `swift-labs`, run `swift test --filter BalanceBoundaryTests`. The starter compiles but fails assertions intentionally.
2. In `Sources/AcademyCore/BalanceBoundary.swift`, finish `BalanceUseCase.load`: reject blank account identifiers before calling the port; pass the original identifier unchanged; propagate errors.
3. In `BalanceHTTPAdapter.balance`, call the injected transport exactly once, map 401 and 403 before decoding, reject all other statuses except 200, and decode the synthetic body `{"minor":12500,"currency":"INR"}`. Reject malformed data, noninteger or out-of-range minor units and any other currency. Negative balances are allowed by this fictional contract; no amount may be invented after failure. Preserve thrown transport errors.
4. Rerun the tests. Add an independent fixture for Int64.min and assert the exact domain value. Explain why a successful fake suite does not establish the real adapter contract.
5. After your attempt, compare `solutions/BalanceBoundary.swift`; run `python3 tests/check_reference.py` from the repository root to test all separate reference files without altering the starter.

## Production transfer
The composition root chooses a reader; the use case depends on the port and does not construct transport. A real URLSession transport would need endpoint/authentication handling, cancellation, request encoding and contract integration tests. Server-side authorization remains mandatory; no credentials in fixtures. Do not automatically retry a failure or replace a missing balance with zero.

References: [Swift protocols](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/protocols/), [Foundation JSONDecoder](https://developer.apple.com/documentation/foundation/jsondecoder).
