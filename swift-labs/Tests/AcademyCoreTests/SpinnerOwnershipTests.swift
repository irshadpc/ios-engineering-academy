import XCTest

@MainActor
private final class PausedRead {
    private var reply: CheckedContinuation<Int, Never>?
    private var entered: CheckedContinuation<Void, Never>?

    func fetch() async -> Int {
        await withCheckedContinuation { continuation in
            reply = continuation
            entered?.resume()
            entered = nil
        }
    }

    func waitUntilStarted() async {
        if reply == nil { await withCheckedContinuation { entered = $0 } }
    }

    func release(_ value: Int) {
        let continuation = reply
        reply = nil
        continuation?.resume(returning: value)
    }
}

@MainActor
private final class ReceiptScreen {
    private var generation = 0
    private var task: Task<Void, Never>?
    private(set) var loading = false
    private(set) var receipt: Int?

    func dismiss() {
        generation += 1
        task?.cancel()
        task = nil
        loading = false
    }

    func start(_ read: PausedRead, guardCleanup: Bool) -> Task<Void, Never> {
        generation += 1
        let id = generation
        loading = true
        let request = Task { [weak self] in
            defer {
                if !guardCleanup || self?.generation == id { self?.loading = false }
            }
            let value = await read.fetch()
            guard !Task.isCancelled, self?.generation == id else { return }
            self?.receipt = value
        }
        task = request
        return request
    }
}

@MainActor
final class SpinnerOwnershipTests: XCTestCase {
    func testCancelledExitBeforeCurrentReply() async {
        for guarded in [false, true] {
            let model = ReceiptScreen()
            let a = PausedRead(), b = PausedRead()
            let old = model.start(a, guardCleanup: guarded)
            await a.waitUntilStarted()
            model.dismiss()
            XCTAssertTrue(old.isCancelled)
            let new = model.start(b, guardCleanup: guarded)
            await b.waitUntilStarted()
            a.release(17)
            await old.value
            XCTAssertNil(model.receipt)
            XCTAssertEqual(model.loading, guarded)
            b.release(42)
            await new.value
            XCTAssertEqual(model.receipt, 42)
            XCTAssertFalse(model.loading)
        }
    }

    func testCurrentReplyBeforeCancelledExit() async {
        let model = ReceiptScreen()
        let a = PausedRead(), b = PausedRead()
        let old = model.start(a, guardCleanup: true)
        await a.waitUntilStarted()
        model.dismiss()
        let new = model.start(b, guardCleanup: true)
        await b.waitUntilStarted()
        b.release(42)
        await new.value
        XCTAssertEqual(model.receipt, 42)
        a.release(17)
        await old.value
        XCTAssertEqual(model.receipt, 42)
        XCTAssertFalse(model.loading)
    }
}
