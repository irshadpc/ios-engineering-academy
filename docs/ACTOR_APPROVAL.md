# Native Swift challenge: asynchronous local approval

**Prerequisites:** Actor isolation and reentrancy, value semantics, basic XCTest. This Swift Package Manager challenge uses a synthetic local budget, not actual money, authorization, or a remote payment. The browser reentrancy lab is a conceptual companion, not this executable implementation.

## Predict and reproduce

From the repository root:

```sh
cd swift-labs
swift test --filter ApprovalBudgetTests
```

Read `Sources/AcademyCore/ApprovalBudget.swift`. The intentionally incomplete starter checks available budget before suspending for validation. With a budget of 100, A requests 80 and B requests 70. Both validators enter before either finishes. Predict both completion orders, then run the tests. Record the returned decisions and remaining budget; the invariant is nonnegative remaining budget and at most one approval for these amounts. A validator here is observation only: no debit, reservation, or remote write.

## Repair independently

Keep validation async and do not block the executor. Check cancellation at the relevant commit boundary, reject invalid amounts, propagate validator errors, and decide using current state. Keep the check and mutation within one non-suspending actor-isolated transition. Do not use a sleep to choose a schedule. Compare your implementation against the contract and tests before consulting the separate `solutions/ApprovalBudget.swift` reference.

`ApprovalBudgetTests` explicitly acknowledges each validator's entry and releases gates in A-first and B-first order. The timeout bounds failure; it does not order tasks. Further cases cover cancellation while validation is suspended (the validator ignores cancellation), rejection/error, invalid/insufficient amounts without validation, and the exact integer-limit budget. Test the cancellation case by predicting the result before running; cancellation is cooperative, not a transaction rollback. A cancellation arriving after the check may not prevent the local commit. A real remote side effect needs stable operation identity and reconciliation rather than this local-only policy.

## Transfer and evidence

Compare revalidation (can refuse after an expensive check) with reservation (requires expiry/release and recovery). Extend with a separately designed reservation API; test a duplicate request and an unknown outcome without pretending local state is authoritative. Record the Swift version, test command, both order outcomes, your invariant, and one untested failure boundary. For the complete reference suite use `python3 tests/check_reference.py` from the root (copies solutions into a temporary package; does not edit the starter).

Primary guidance: [SE-0306 Actors](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0306-actors.md), [Task.checkCancellation()](https://developer.apple.com/documentation/swift/task/checkcancellation%28%29). These explain reentrancy and cooperative cancellation; neither establishes distributed exactly-once payment execution.
