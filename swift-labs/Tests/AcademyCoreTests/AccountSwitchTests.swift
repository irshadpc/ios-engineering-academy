import XCTest

@MainActor
private final class BalanceTile {
    private var active = ""
    private var request = 0
    enum State: Equatable { case loading, balance(Int), retry, idle }
    private(set) var state = State.idle
    var amount: Int? {
        if case .balance(let value) = state { return value }
        return nil
    }

    func refresh(_ account: String, fetch: @MainActor () async throws -> Int?) async {
        request += 1
        let id = request
        active = account
        state = .loading
        let next: State
        do {
            let reply = try await fetch()
            try Task.checkCancellation()
            next = reply.map(State.balance) ?? .idle
        } catch is CancellationError {
            next = .idle
        } catch {
            next = Task.isCancelled ? .idle : .retry
        }
        guard active == account, request == id else { return }
        state = next
    }
}

final class AccountSwitchTests: XCTestCase {
    // Inject the intervening actions inside the fetch. No timing or thread assumptions.
    @MainActor
    func testLateBalanceCannotCrossAccounts() async {
        let tile = BalanceTile()
        await tile.refresh("A") { 40 }
        await tile.refresh("A") {
            await tile.refresh("B") {
                XCTAssertNil(tile.amount)
                return 0
            }
            XCTAssertEqual(tile.amount, 0)
            return 80
        }
        XCTAssertEqual(tile.amount, 0)
    }

    @MainActor
    func testReturnVisitRejectsEarlierRequestForSameAccount() async {
        let tile = BalanceTile()
        await tile.refresh("A") {
            await tile.refresh("B") {
                await tile.refresh("A") { 25 }
                return nil
            }
            XCTAssertEqual(tile.amount, 25)
            return 80
        }
        XCTAssertEqual(tile.amount, 25)
    }

    private enum Failure: Error { case timeout }

    @MainActor
    func testTimeoutOnlyOffersRetryForCurrentRequest() async {
        let tile = BalanceTile()
        await tile.refresh("A") {
            await tile.refresh("B") { 0 }
            throw Failure.timeout
        }
        XCTAssertEqual(tile.state, .balance(0))
        await tile.refresh("B") { throw Failure.timeout }
        XCTAssertEqual(tile.state, .retry)
    }

    @MainActor
    func testCancelledFetchReturningSuccessCannotClearNewerLoad() async {
        let tile = BalanceTile()
        // The fake deliberately ignores cancellation until released.
        let (events, started) = AsyncStream<CheckedContinuation<Int?, Never>>.makeStream()
        let old = Task { @MainActor in
            await tile.refresh("A") {
                await withCheckedContinuation { continuation in
                    started.yield(continuation)
                    started.finish()
                }
            }
        }
        var iterator = events.makeAsyncIterator()
        guard let release = await iterator.next() else { return XCTFail("Missing paused fetch") }
        await tile.refresh("B") {
            old.cancel()
            release.resume(returning: 80)
            await old.value
            XCTAssertEqual(tile.state, .loading)
            return 0
        }
        XCTAssertEqual(tile.state, .balance(0))
    }

    @MainActor
    func testCancelledCurrentRequestEndsInIdle() async {
        let tile = BalanceTile()
        let task = Task { @MainActor in await tile.refresh("A") { 80 } }
        task.cancel()
        await task.value
        XCTAssertEqual(tile.state, .idle)
    }
}
