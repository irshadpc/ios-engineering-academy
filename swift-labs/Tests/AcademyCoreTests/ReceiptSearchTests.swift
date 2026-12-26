import XCTest
@testable import AcademyCore

private enum SearchFixtureError: Error { case offline }
// One gate per invocation, regardless of query. Entry acknowledges start;
// release chooses completion order. Timeout is a failure bound, not scheduling.
private actor SearchResultGate {
    let entered: XCTestExpectation
    private var result: [String]?
    private var waiter: CheckedContinuation<[String], Never>?
    init(_ entered: XCTestExpectation) { self.entered = entered }
    func load() async -> [String] {
        entered.fulfill()
        if let result { return result }
        return await withCheckedContinuation { waiter = $0 }
    }
    func release(_ ids: [String]) {
        result = ids
        waiter?.resume(returning: ids)
        waiter = nil
    }
}

final class ReceiptSearchTests: XCTestCase, @unchecked Sendable {
    private func competing(sameQuery: Bool, newestFirst: Bool) async throws {
        let model = ReceiptSearchCoordinator()
        let queryB = sameQuery ? "coffee" : "train"
        let enteredA = expectation(description: "A reached loader")
        let enteredB = expectation(description: "B reached loader")
        let aGate = SearchResultGate(enteredA), bGate = SearchResultGate(enteredB)
        let a = Task { try await model.search(query: "coffee") { _ in await aGate.load() } }
        await fulfillment(of: [enteredA], timeout: 3)
        let b = Task { try await model.search(query: queryB) { _ in await bGate.load() } }
        await fulfillment(of: [enteredB], timeout: 3)
        if newestFirst {
            await bGate.release(["B"])
            let acceptedB = try await b.value
            XCTAssertTrue(acceptedB)
            await aGate.release(["A"])
            let acceptedA = try await a.value
            XCTAssertFalse(acceptedA)
        } else {
            await aGate.release(["A"])
            let acceptedA = try await a.value
            XCTAssertFalse(acceptedA)
            let intermediate = await model.snapshot()
            XCTAssertNil(intermediate, "A must not flash while B is pending")
            await bGate.release(["B"])
            let acceptedB = try await b.value
            XCTAssertTrue(acceptedB)
        }
        let final = await model.snapshot()
        XCTAssertEqual(final, .init(query: queryB, receiptIDs: ["B"]))
    }
    func testDifferentQueriesReverseCompletion() async throws {
        try await competing(sameQuery: false, newestFirst: true)
    }
    func testRepeatedQueryReverseCompletion() async throws {
        try await competing(sameQuery: true, newestFirst: true)
    }
    func testRepeatedQueryForwardCompletion() async throws {
        try await competing(sameQuery: true, newestFirst: false)
    }
    func testLatestFailureDoesNotResurrectOldResponse() async throws {
        let model = ReceiptSearchCoordinator()
        _ = try await model.search(query: "previous") { _ in ["P"] }
        let entered = expectation(description: "A pending")
        let gate = SearchResultGate(entered)
        let a = Task { try await model.search(query: "coffee") { _ in await gate.load() } }
        await fulfillment(of: [entered], timeout: 3)
        do {
            _ = try await model.search(query: "coffee") { _ in throw SearchFixtureError.offline }
            XCTFail("Expected loader error")
        } catch { XCTAssertTrue(error is SearchFixtureError) }
        await gate.release(["A"])
        let accepted = try await a.value
        XCTAssertFalse(accepted)
        let final = await model.snapshot()
        XCTAssertEqual(final, .init(query: "previous", receiptIDs: ["P"]))
    }
    func testCancelledLatestCannotPublishLateSuccess() async throws {
        let model = ReceiptSearchCoordinator()
        _ = try await model.search(query: "previous") { _ in ["P"] }
        let entered = expectation(description: "request pending")
        let gate = SearchResultGate(entered)
        let pending = Task { try await model.search(query: "coffee") { _ in await gate.load() } }
        await fulfillment(of: [entered], timeout: 3)
        pending.cancel()
        await gate.release(["late"])
        do { _ = try await pending.value; XCTFail("Expected cancellation") }
        catch { XCTAssertTrue(error is CancellationError) }
        let final = await model.snapshot()
        XCTAssertEqual(final, .init(query: "previous", receiptIDs: ["P"]))
    }
    func testEmptyLatestResultIsValid() async throws {
        let model = ReceiptSearchCoordinator()
        _ = try await model.search(query: "coffee") { _ in ["P"] }
        let accepted = try await model.search(query: "train") { _ in [] }
        XCTAssertTrue(accepted)
        let final = await model.snapshot()
        XCTAssertEqual(final, .init(query: "train", receiptIDs: []))
    }
}
