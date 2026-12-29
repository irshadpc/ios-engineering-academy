import XCTest

private enum ReceiptFailure: Error { case unavailable }

// One reader, one waiter. The receipt failure is gated on a parked balance.
private actor PendingBalance {
    private var reader: CheckedContinuation<Void, Never>?
    private var ready: CheckedContinuation<Void, Never>?
    private(set) var cancelledAtExit: Bool?

    func read() async -> Int? {
        await withTaskCancellationHandler {
            await withCheckedContinuation { continuation in
                reader = continuation
                ready?.resume()
                ready = nil
            }
        } onCancel: {
            Task { await self.release() }
        }
        cancelledAtExit = Task.isCancelled
        return Task.isCancelled ? nil : 80
    }

    func failReceipts() async throws -> Int {
        if reader == nil {
            await withCheckedContinuation { ready = $0 }
        }
        throw ReceiptFailure.unavailable
    }

    func release() {
        reader?.resume()
        reader = nil
    }
}

final class RefreshFailureTests: XCTestCase {
    @MainActor
    func testRecoverInsideScopeKeepsBalance() async {
        let gate = PendingBalance()
        async let amount = gate.read()
        async let count = gate.failReceipts()
        do {
            _ = try await count
            XCTFail("Expected a receipt error")
        } catch ReceiptFailure.unavailable {
            let beforeReply = await gate.cancelledAtExit
            XCTAssertNil(beforeReply)
        } catch {
            XCTFail("Unexpected error: \(error)")
        }
        await gate.release()
        let result = await amount
        XCTAssertEqual(result, 80)
        let cancelled = await gate.cancelledAtExit
        XCTAssertEqual(cancelled, false)
    }

    @MainActor
    func testLeavingScopeCancelsAndJoinsBeforeCatch() async {
        let gate = PendingBalance()
        do {
            async let amount = gate.read()
            async let count = gate.failReceipts()
            _ = try await count
            await gate.release()
            _ = await amount
            XCTFail("Expected a receipt error")
        } catch ReceiptFailure.unavailable {
            let cancelled = await gate.cancelledAtExit
            XCTAssertEqual(cancelled, true, "The sibling must exit before this catch")
        } catch {
            XCTFail("Unexpected error: \(error)")
        }
    }
}
