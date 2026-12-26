import Foundation
import XCTest
@testable import AcademyCore

private enum RetryFixtureError: Error, Equatable { case exhausted, waitFailed }

private actor ReadScript: BalanceTransport {
    enum Step: Sendable {
        case response(Int), transportError(URLError.Code), cancelThenReturn, cancelThenTimeout
    }
    private var steps: [Step]
    private var accounts: [String] = []
    private var waits = 0

    init(_ steps: [Step]) { self.steps = steps }
    func fetchBalance(accountID: String) async throws -> BalanceResponse {
        accounts.append(accountID)
        guard !steps.isEmpty else { throw RetryFixtureError.exhausted }
        switch steps.removeFirst() {
        case .response(let status):
            return BalanceResponse(status: status, body: Data("fixture".utf8))
        case .transportError(let code):
            throw URLError(code)
        case .cancelThenReturn:
            withUnsafeCurrentTask { $0?.cancel() }
            return BalanceResponse(status: 200, body: Data())
        case .cancelThenTimeout:
            withUnsafeCurrentTask { $0?.cancel() }
            throw URLError(.timedOut)
        }
    }
    func wait() { waits += 1 }
    func recorded() -> ([String], Int) { (accounts, waits) }
}

final class RetryingBalanceTransportTests: XCTestCase, @unchecked Sendable {
    private let account = "A& B"

    private func transport(_ script: ReadScript) -> RetryingBalanceTransport {
        RetryingBalanceTransport(upstream: script, waitBeforeRetry: { await script.wait() })
    }

    private func assertTrace(_ script: ReadScript, accounts: [String], waits: Int, file: StaticString = #filePath, line: UInt = #line) async {
        let recorded = await script.recorded()
        XCTAssertEqual(recorded.0, accounts, file: file, line: line)
        XCTAssertEqual(recorded.1, waits, file: file, line: line)
    }

    func testTimeoutThenSuccessUsesSameIDAndOneWait() async {
        let script = ReadScript([.transportError(.timedOut), .response(200)])
        do {
            let result = try await transport(script).fetchBalance(accountID: account)
            XCTAssertEqual(result.status, 200)
            XCTAssertEqual(result.body, Data("fixture".utf8))
        } catch { XCTFail("Expected timeout recovery, got \(error)") }
        await assertTrace(script, accounts: [account, account], waits: 1)
    }

    func testSecondTimeoutIsTerminal() async {
        let script = ReadScript([.transportError(.timedOut), .transportError(.timedOut), .response(200)])
        do { _ = try await transport(script).fetchBalance(accountID: account); XCTFail("Expected timeout") }
        catch { XCTAssertEqual((error as? URLError)?.code, .timedOut) }
        await assertTrace(script, accounts: [account, account], waits: 1)
    }

    func testHTTPResponsesIncluding429And503AreNotRetried() async throws {
        for status in [200, 401, 429, 503] {
            let script = ReadScript([.response(status)])
            let result = try await transport(script).fetchBalance(accountID: account)
            XCTAssertEqual(result.status, status)
            XCTAssertEqual(result.body, Data("fixture".utf8))
            await assertTrace(script, accounts: [account], waits: 0)
        }
    }

    func testOtherTransportErrorsIncludingCancellationAreNotRetried() async {
        let codes: [URLError.Code] = [.cancelled, .notConnectedToInternet, .serverCertificateUntrusted]
        for code in codes {
            let script = ReadScript([.transportError(code)])
            do { _ = try await transport(script).fetchBalance(accountID: account); XCTFail("Expected error") }
            catch { XCTAssertEqual((error as? URLError)?.code, code) }
            await assertTrace(script, accounts: [account], waits: 0)
        }
    }

    func testWaitFailurePropagatesWithoutSecondAttempt() async {
        let script = ReadScript([.transportError(.timedOut), .response(200)])
        let wrapper = RetryingBalanceTransport(upstream: script, waitBeforeRetry: {
            await script.wait()
            throw RetryFixtureError.waitFailed
        })
        do { _ = try await wrapper.fetchBalance(accountID: account); XCTFail("Expected wait error") }
        catch { XCTAssertEqual(error as? RetryFixtureError, .waitFailed) }
        await assertTrace(script, accounts: [account], waits: 1)
    }

    func testPreCancelledTaskNeverCallsTransport() async {
        let script = ReadScript([.response(200)])
        let wrapper = transport(script)
        let account = self.account
        let task = Task {
            withUnsafeCurrentTask { $0?.cancel() }
            return try await wrapper.fetchBalance(accountID: account)
        }
        do { _ = try await task.value; XCTFail("Expected cancellation") }
        catch { XCTAssertTrue(error is CancellationError) }
        await assertTrace(script, accounts: [], waits: 0)
    }

    func testCancellationDuringTransportDiscardsLateSuccessOrTimeout() async {
        let steps: [ReadScript.Step] = [.cancelThenReturn, .cancelThenTimeout]
        for step in steps {
            let script = ReadScript([step, .response(200)])
            let wrapper = transport(script)
            let account = self.account
            let task = Task { try await wrapper.fetchBalance(accountID: account) }
            do { _ = try await task.value; XCTFail("Expected cancellation") }
            catch { XCTAssertTrue(error is CancellationError) }
            await assertTrace(script, accounts: [account], waits: 0)
        }
    }

    func testCancellationDuringWaitPreventsRetryEvenIfWaitReturns() async {
        let script = ReadScript([.transportError(.timedOut), .response(200)])
        let wrapper = RetryingBalanceTransport(upstream: script, waitBeforeRetry: {
            await script.wait()
            withUnsafeCurrentTask { $0?.cancel() }
        })
        let account = self.account
        let task = Task { try await wrapper.fetchBalance(accountID: account) }
        do { _ = try await task.value; XCTFail("Expected cancellation") }
        catch { XCTAssertTrue(error is CancellationError) }
        await assertTrace(script, accounts: [account], waits: 1)
    }

    func testCancellationDuringSecondAttemptDiscardsLateSuccessOrTimeout() async {
        let steps: [ReadScript.Step] = [.cancelThenReturn, .cancelThenTimeout]
        for step in steps {
            let script = ReadScript([.transportError(.timedOut), step])
            let wrapper = transport(script)
            let account = self.account
            let task = Task { try await wrapper.fetchBalance(accountID: account) }
            do { _ = try await task.value; XCTFail("Expected cancellation") }
            catch { XCTAssertTrue(error is CancellationError) }
            await assertTrace(script, accounts: [account, account], waits: 1)
        }
    }
}
