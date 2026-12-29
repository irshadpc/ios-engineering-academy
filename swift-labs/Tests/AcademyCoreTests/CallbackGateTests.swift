import XCTest

private enum Signal: Equatable { case success, timeout, cancel }
private enum LookupError: Error { case timeout }

// One lookup per gate. A real adapter also has to route cancellation here.
@MainActor
private final class CallbackGate {
    private var waiter: CheckedContinuation<Int, Error>?
    private var first: Signal?
    private(set) var resumes = 0
    var waiting: Bool { waiter != nil }

    func finish(_ signal: Signal) {
        guard first == nil else { return }
        first = signal
        deliverIfReady()
    }

    func lookup(register: () -> Void) async throws -> Int {
        try await withCheckedThrowingContinuation { continuation in
            waiter = continuation
            deliverIfReady()
            if waiting { register() }
        }
    }

    private func deliverIfReady() {
        guard let signal = first, let continuation = waiter else { return }
        waiter = nil
        resumes += 1
        switch signal {
        case .success: continuation.resume(returning: 80)
        case .timeout: continuation.resume(throwing: LookupError.timeout)
        case .cancel: continuation.resume(throwing: CancellationError())
        }
    }
}

@MainActor
final class CallbackGateTests: XCTestCase {
    func testLateSuccessCannotReplaceTimeout() async {
        let gate = CallbackGate()
        do {
            _ = try await gate.lookup {
                gate.finish(.timeout)
                gate.finish(.success)
            }
            XCTFail("Expected timeout")
        } catch { XCTAssertTrue(error is LookupError) }
        XCTAssertEqual(gate.resumes, 1)
        XCTAssertFalse(gate.waiting)
    }

    func testDuplicateSuccessAndLateTimeout() async throws {
        let gate = CallbackGate()
        let balance = try await gate.lookup {
            gate.finish(.success)
            gate.finish(.success)
        }
        gate.finish(.timeout)
        XCTAssertEqual(balance, 80)
        XCTAssertEqual(gate.resumes, 1)
        XCTAssertFalse(gate.waiting)
    }

    func testExplicitCancellationBeforeAndAfterRegistration() async {
        for early in [true, false] {
            let gate = CallbackGate()
            if early { gate.finish(.cancel) }
            var starts = 0
            do {
                _ = try await gate.lookup {
                    starts += 1
                    gate.finish(.cancel)
                }
                XCTFail("Expected cancellation")
            } catch { XCTAssertTrue(error is CancellationError) }
            gate.finish(.success)
            XCTAssertEqual(starts, early ? 0 : 1)
            XCTAssertEqual(gate.resumes, 1)
            XCTAssertFalse(gate.waiting)
        }
    }
}
