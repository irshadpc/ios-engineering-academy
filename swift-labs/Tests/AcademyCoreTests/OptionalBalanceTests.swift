import XCTest

final class OptionalBalanceTests: XCTestCase {
    private enum Request {
        case loading
        case success(Int?)
        case failure
    }

    private enum Tile: Equatable {
        case loading, unavailable, retry
        case rupees(Int)
    }

    private func render(_ request: Request) -> Tile {
        switch request {
        case .loading: return .loading
        case .failure: return .retry
        case .success(let amount):
            guard let amount else { return .unavailable }
            return .rupees(amount)
        }
    }

    func testFirstLoadPreservesPresenceAndSign() {
        let cases: [(Request, Tile)] = [
            (.success(nil), .unavailable),
            (.success(0), .rupees(0)),
            (.success(-25), .rupees(-25)),
            (.success(80), .rupees(80)),
            (.failure, .retry)
        ]
        for (reply, expected) in cases {
            XCTAssertEqual([Request.loading, reply].map(render), [.loading, expected])
        }
    }

    func testRetryCanConfirmZero() {
        let events: [Request] = [.loading, .failure, .loading, .success(0)]
        XCTAssertEqual(events.map(render), [.loading, .retry, .loading, .rupees(0)])
    }

    private enum RefreshTile: Equatable {
        case cached(rupees: Int, confirmedAt: Int)
        case finished(Tile)
    }

    // Minutes since 09:00. The clock is an input so the boundary is deterministic.
    private func finish(_ reply: Request, at minute: Int) -> RefreshTile {
        let confirmedAt = 0
        if case .failure = reply, minute - confirmedAt < 5 {
            return .cached(rupees: 80, confirmedAt: confirmedAt)
        }
        return .finished(render(reply))
    }

    func testTimeoutDoesNotRenewTheCache() {
        let starts = [3, 4]
        let tiles = starts.map { finish(.failure, at: $0 + 1) }
        XCTAssertEqual(tiles, [.cached(rupees: 80, confirmedAt: 0), .finished(.retry)])
    }

    func testSuccessReplacesEvenAnEligibleCache() {
        for minute in [4, 5] {
            XCTAssertEqual(finish(.success(nil), at: minute), .finished(.unavailable))
            XCTAssertEqual(finish(.success(0), at: minute), .finished(.rupees(0)))
        }
    }
}
