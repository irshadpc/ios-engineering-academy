# Native Swift challenge: the receipt list travels backwards

A receipt search shows new results, then suddenly old results. Both searches can use the exact same query. Expected: after B starts, only B may publish results. Observed: A's late response replaces B. Is the problem data isolation, request identity, or a wrong server payload?

Prerequisites: Swift actors, async/await, dependency injection and XCTest. The browser testing lab is conceptual; this package runs real Swift tasks with synthetic receipt IDs and no network.

## Predict, attempt, observe

Before running, read the starter ReceiptSearch.swift in swift-labs/Sources/AcademyCore. Record the expected and observed visible ID, one falsifiable hypothesis and the smallest experiment that could distinguish it. Predict these schedules; A starts before B, both fake loaders acknowledge entry.

| Completion | Queries | Expected publication |
|---|---|---|
| B then A | Different | B only |
| B then A | Identical | B only |
| A then B | Identical | B only; no flash of A |
| B fails then A returns | Identical | Neither; retain prior snapshot |

From swift-labs run: `swift test --filter ReceiptSearchTests`.

The starter checks matching query text, not request identity. A test that only looks for a nonempty list cannot detect freshness. Change only the coordinator; keep the tests and their deterministic entry/release gates. Ensure the start identity is revalidated at publication after suspension. Handle cancellation before start and before committing late success. Do not use sleeps or assume cancellation stops an uncooperative loader.

The contract returns true only for publication, false for supersession. Loader errors propagate to their caller; no successful result is published by a failed call. New starts supersede prior starts even if the new request fails. Failed/cancelled latest requests leave the last successful snapshot intact; an empty result is valid. Generation overflow rejects a new start rather than wrapping. Cancellation is cooperative, not atomic with the commit, and cannot undo a completed publication. This actor does not own error/loading UI; scope those separately to the active request.

## Defend and transfer

Record Swift version, exact command, failing-before/passing-after assertions, gate release order, revised explanation, and one remaining risk. Only after the attempt compare solutions/ReceiptSearch.swift (outside the site); from root `python3 tests/check_reference.py` copies references into a temporary package. Cancellation conserves resources but is not a replacement for a generation guard.

Transfer: design logout/reset that prevents an outstanding request from repopulating another user's view. Write a deterministic failing test first. Distinguish account/session identity from request identity; clear previous-account data and guard all late completions. Escalate with a minimal synthetic trace, expected and actual snapshot, test and version; no customer query or receipt IDs. For production use a reversible rollout, monitor freshness defects without sensitive payload logging, and never weaken account isolation during rollback.

Primary sources: [Swift Evolution SE-0306 actor reentrancy](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0306-actors.md#actor-reentrancy), [Swift concurrency cancellation](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/#Task-Cancellation).
