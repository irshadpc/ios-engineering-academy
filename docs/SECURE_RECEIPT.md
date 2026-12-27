# Native Swift challenge: receipt refresh stops after relock

A receipt refresh succeeded while unlocked. The next refresh, while locked, cannot obtain its existing credential. Expected: no new request when the credential cannot be read, and no reuse of the previous credential. Observed: a buggy coordinator may treat every failure as logout or send a stale cached secret. Decide which boundary failed before changing storage policy.

Prerequisites: Swift enum, throwing functions, protocol injection, XCTest. Use only synthetic bytes; the local fixture does not execute Keychain APIs or remote networking. The synchronous orchestration is intentionally small; it is not a recommendation to perform blocking I/O on the main actor.

## Predict, attempt, observe

Read the starter `swift-labs/Sources/AcademyCore/SecureReceiptRefresh.swift` and tests. Before running, write the expected result and number of attempted requests for each input: temporarily unavailable, missing, nonempty credential with a denied server response, empty data, unexpected storage error, and transport failure. Identify the assumption that a previous successful read can be reused; falsify it by running a success followed by a relock with one fixture change.

From `swift-labs`, run `swift test --filter SecureReceiptRefreshTests`. The unimplemented starter should fail the challenge assertions. Change only the coordinator. The contract differentiates temporary deferral and sign-in-required, rejects empty data, and propagates unexpected errors. One server call is allowed only for a nonempty current credential. A denial is not a successful read. Never add weaker fallback storage, automatic retries or a cache to pass the tests.

Record actual assertion output, expected vs observed reads and requests, revised explanation, and the smallest next test. After an attempt, compare the separate reference in `solutions/SecureReceiptRefresh.swift` outside the website. Run `python3 tests/check_reference.py` from the repository root to test reference solutions in a temporary package.

## Break, defend, transfer

Transfer: add a deterministic test where a credential is available, the server denies it, and the next invocation reports missing. Predict both outcomes and the request count; verify the coordinator never interprets local readability as authorization. For an actual iOS adapter, use an isolated test service and dummy item on an authorized device; record device lock state, configured accessibility and OSStatus only. Consult Apple's [Keychain Services](https://developer.apple.com/documentation/security/keychain-services) and [item accessibility](https://developer.apple.com/documentation/security/ksecattraccessible). Do not equate all unexpected errors with a locked device or missing item. Stop and escalate unexpected access with a minimal synthetic reproduction. Native device verification, asynchronous cancellation, token rotation races and server policy are outside this fixture.

Defend the trade-off between availability and exposure: do not weaken item accessibility merely to make background refresh work. In a production rollout retain the previous approved access policy, use a reversible feature switch for refresh scheduling, and observe non-sensitive outcome counts. Roll back the scheduling change if expected deferrals become unauthorized calls; do not log credentials or payloads.
