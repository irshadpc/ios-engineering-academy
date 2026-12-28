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
}
