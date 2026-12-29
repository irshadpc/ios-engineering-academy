import XCTest

// A serial fake. Concurrent access would require isolation.
private final class ExportSlot {
    private var pending: (() -> Void)?
    func register(_ action: @escaping () -> Void) { pending = action }
    func cancel() { pending = nil }
    func finish() {
        let action = pending
        pending = nil
        action?()
    }
}

private func preview(_ action: () -> Void) { action() }

final class ExportCallbackTests: XCTestCase {
    func testEditBetweenRegistrationAndFinish() {
        let live = ExportSlot()
        let frozen = ExportSlot()
        var amount = 100
        var receipts = [Int]()
        preview { receipts.append(amount) }
        live.register { receipts.append(amount) }
        frozen.register { [amount] in receipts.append(amount) }
        amount = 150
        XCTAssertEqual(receipts, [100])
        live.finish()
        frozen.finish()
        live.finish()
        frozen.finish()
        XCTAssertEqual(receipts, [100, 150, 100])
    }

    func testCancelReleasesCaptureAndIgnoresLateFinish() {
        final class Token {}
        let slot = ExportSlot()
        weak var witness: Token?
        do {
            let token = Token()
            witness = token
            slot.register { [token] in XCTFail("Unexpected delivery with \(token)") }
        }
        XCTAssertNotNil(witness)
        slot.cancel()
        XCTAssertNil(witness)
        slot.finish()
    }

    func testReentrantFinishCannotSendTwice() {
        let slot = ExportSlot()
        var calls = 0
        slot.register {
            calls += 1
            if calls == 1 { slot.finish() }
        }
        slot.finish()
        XCTAssertEqual(calls, 1)
    }
}
