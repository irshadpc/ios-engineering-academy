# Native Swift challenge: stable receipt identity and draft lifetime

**Prerequisites:** Swift values, collections, identity, source of truth. The browser row-identity playground is conceptual. This exercise executes a real Swift value-type feature store, independent of SwiftUI. A later Xcode exercise must verify actual rendering and accessibility.

## Predict, then run

```sh
cd swift-labs
swift test --filter ReceiptDraftTests
```

Start with A (Coffee), B (Train), and an unsaved draft on B. Predict the result after reversing the list, inserting C at the top, filtering out B, deleting B from the complete snapshot, and receiving an edit from a stale B editor. The starter keys drafts by position and intentionally fails several cases. A mutable title is not a stable identifier either.

## Repair the feature state

In `Sources/AcademyCore/ReceiptDrafts.swift`, store drafts by domain ID and reconcile against the complete snapshot. Keep these contracts:

- A reorder or title change preserves edits attached to surviving IDs.
- Filtering is read-only: hidden rows remain in the complete snapshot and keep drafts.
- A deleted identity discards its draft; a stale edit for a currently absent ID is rejected.
- A duplicate-ID snapshot is rejected atomically. A later reintroduction starts without the discarded draft.
- The store is a value type. Copies can diverge independently.

The model assumes authoritative complete snapshots and stable domain IDs that are never reassigned to a different logical receipt. Do not feed paginated or filtered results into snapshot replacement. A delayed edit after a delete/reintroduce of the same ID needs a generation token if the product requires rejection; this exercise only rejects currently absent IDs. The discard-on-removal policy is explicit, not a universal product rule: a real app may require confirmation or durable draft storage.

Use the separate `solutions/ReceiptDrafts.swift` only after your attempt. Seven deterministic XCTest methods verify the contracts. Record expected and actual ID→draft mappings rather than simulated screenshots or benchmark counts.

## Transfer to an iOS view

In Xcode, place the feature store in a stable feature owner (for example private `@State` when view-owned). Render the filtered projection using `ForEach` over identifiable receipts and route edits using the row's domain ID, not its displayed index. Keep temporary focus/animation state local to each row; lift drafts to the feature owner if they must survive hiding a row. Test reorder, filter, navigation away/back, Dynamic Type and VoiceOver on an actual iOS target. No SwiftUI/device execution is claimed by the portable tests. Drafts are in memory only; logout, disk persistence and cross-session isolation are separate requirements.

Independent task: test replacing the feature owner on logout, decide which state must be erased, and add an ID-generation strategy for delayed edits. Explain the tradeoff between retaining drafts and discarding sensitive or obsolete edits.

Primary references: [Apple Demystify SwiftUI](https://developer.apple.com/videos/play/wwdc2021/10022/), [SwiftUI State](https://developer.apple.com/documentation/swiftui/state).
