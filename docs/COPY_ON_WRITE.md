# Native Swift challenge: value semantics with shared storage

**Prerequisites:** values and references, ARC, arrays and XCTest. The browser Copy-on-write lab is a conceptual illustration. The existing `CopyOnWriteTests` exercise actual Swift Array behavior with value and reference elements; this challenge adds a separate custom storage wrapper.

## Predict and reproduce

From the repository root:

```sh
cd swift-labs
swift test --filter CopyOnWriteTests
swift test --filter ReceiptBufferTests
```

The first suite should pass unchanged. The second compiles but intentionally fails shared-storage mutation assertions in the starter. Open `Sources/AcademyCore/ReceiptBuffer.swift` and trace assignment, append, replace, and remove. Predict which buffers share the outer storage class before and after each mutation. In the incorrect starter, repairing one mutation path alone is insufficient.

## Repair independently

Keep the backing class private. Implement the single uniqueness boundary used by all mutators using Swift's `isKnownUniquelyReferenced`. Clone the wrapper's storage when uniqueness is not known, then mutate; a unique owner should reuse its outer storage. Validate a replacement index and empty removal before detaching. The immutable getter returns an Array of value-type receipt lines, not the backing class. Never expose the backing reference or use `@unchecked Sendable` to silence isolation errors. After attempting the tests, compare with the separate `solutions/ReceiptBuffer.swift` reference.

The internal identity property is only an observable test seam for this explicit outer class; it is not an Array buffer pointer or count of allocations. The tests check assignment sharing, independent append/replace/remove, unique mutation, invalid/empty operations, exported array independence and multiple snapshots. An Array stored inside the class also has its own value semantics and storage optimization. The class identity test proves the wrapper's detachment policy, not the cost or timing of the underlying array allocation. The elements here are value types; reference elements need an explicit ownership/copy policy.

## Transfer and evidence

Draw three owners before and after one mutation. Explain why uniqueness is not a synchronization primitive or proof of concurrency safety. Avoid concurrently accessing a mutable buffer; use an appropriate isolation strategy. Extend the challenge with a batch mutation that validates all indices before any changes. Record the Swift version, test command, identity observations, failure cases and any measured Release-build allocation data (if collected); do not infer a benchmark from these tests. This example is synthetic receipt data, not a ledger or payment authorization system.

For all reference tests use `python3 tests/check_reference.py` from the repository root; this copies solutions into a temporary package without editing the starter. Primary references: [Swift Structures and Classes](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/classesandstructures/) and [isKnownUniquelyReferenced](https://developer.apple.com/documentation/swift/isknownuniquelyreferenced%28_%3A%29-5kvtu).
