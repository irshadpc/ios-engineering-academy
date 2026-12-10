import XCTest
@testable import AcademyCore
final class AcademyCoreTests: XCTestCase, @unchecked Sendable {
    func testLedgerReplayAndConflict() throws {
        var ledger = Ledger()
        try ledger.apply(.init(id: "a", cents: 100))
        try ledger.apply(.init(id: "a", cents: 100))
        XCTAssertEqual(ledger.balance, 100)
        XCTAssertThrowsError(try ledger.apply(.init(id: "a", cents: 200))) { XCTAssertEqual($0 as? LedgerError, .conflictingID) }
        XCTAssertEqual(ledger.balance, 100)
    }
    func testInvalidIDAndOverflow() throws {
        var ledger = Ledger()
        XCTAssertThrowsError(try ledger.apply(.init(id: "  ", cents: 1)))
        try ledger.apply(.init(id: "max", cents: .max))
        XCTAssertThrowsError(try ledger.apply(.init(id: "overflow", cents: 1)))
        XCTAssertEqual(ledger.balance, .max)
        try ledger.apply(.init(id: "overflow", cents: -1))
        XCTAssertEqual(ledger.balance, Int64.max - 1)
    }
    func testOutbox() async throws {
        let outbox = PendingOutbox()
        try await outbox.enqueue(.init(id: "b", cents: 2))
        try await outbox.enqueue(.init(id: "a", cents: 1))
        try await outbox.enqueue(.init(id: "a", cents: 1))
        let before = await outbox.snapshot()
        XCTAssertEqual(before.map(\.id), ["a", "b"])
        do { try await outbox.enqueue(.init(id: "a", cents: 9)); XCTFail("conflict accepted") } catch { XCTAssertEqual(error as? LedgerError, .conflictingID) }
        await outbox.acknowledge(id: "a")
        await outbox.acknowledge(id: "missing")
        let after = await outbox.snapshot()
        XCTAssertEqual(after.map(\.id), ["b"])
    }
    func testHTTP() {
        XCTAssertEqual(classify(status: 200, safeToRetry: false), .success)
        XCTAssertEqual(classify(status: 204, safeToRetry: true), .success)
        XCTAssertEqual(classify(status: 401, safeToRetry: true), .unauthorized)
        XCTAssertEqual(classify(status: 429, safeToRetry: true), .retry)
        XCTAssertEqual(classify(status: 503, safeToRetry: false), .terminal)
        XCTAssertEqual(classify(status: 400, safeToRetry: true), .terminal)
    }
}

extension AcademyCoreTests {
    func testMoney() throws {
        let a = Money(minor: 125, currency: "INR")
        XCTAssertEqual(try a.adding(.init(minor: 25, currency: "INR")).minor, 150)
        XCTAssertThrowsError(try a.adding(.init(minor: 25, currency: "USD")))
        XCTAssertThrowsError(try Money(minor: .max, currency: "INR").adding(.init(minor: 1, currency: "INR")))
    }
    func testOwnership() {
        var owner: Owner? = Owner()
        weak var observer = owner
        owner?.install(); owner?.fire()
        XCTAssertEqual(owner?.count, 1)
        owner = nil
        XCTAssertNil(observer)
    }
}
