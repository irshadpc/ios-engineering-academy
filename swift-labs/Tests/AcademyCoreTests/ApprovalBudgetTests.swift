import XCTest
@testable import AcademyCore

// One gate per call. Expectations acknowledge validator entry; release selects the exact
// completion order. Timeout is a failure bound, never the mechanism that orders requests.
private actor ApprovalGate {
    private let entered: XCTestExpectation
    private var result: Bool?
    private var waiter: CheckedContinuation<Bool, Never>?

    init(entered: XCTestExpectation) { self.entered = entered }

    func validate() async -> Bool {
        entered.fulfill()
        if let result { return result }
        return await withCheckedContinuation { waiter = $0 }
    }

    func release(_ value: Bool) {
        result = value
        waiter?.resume(returning: value)
        waiter = nil
    }
}

private actor ValidationCounter {
    private var value = 0
    func record() -> Bool { value += 1; return true }
    func calls() -> Int { value }
}

private enum FixtureError: Error, Equatable { case rejected }

final class ApprovalBudgetTests: XCTestCase, @unchecked Sendable {
    private func assertCompetingApprovals(firstA: Bool) async throws {
        let budget = try ApprovalBudget(available: 100)
        let enteredA = expectation(description: "A reached validation")
        let enteredB = expectation(description: "B reached validation")
        let gateA = ApprovalGate(entered: enteredA)
        let gateB = ApprovalGate(entered: enteredB)
        let a = Task { try await budget.approve(amount: 80) { await gateA.validate() } }
        await fulfillment(of: [enteredA], timeout: 3)
        let b = Task { try await budget.approve(amount: 70) { await gateB.validate() } }
        await fulfillment(of: [enteredB], timeout: 3)
        let before = await budget.remaining()
        XCTAssertEqual(before, 100)
        if firstA {
            await gateA.release(true)
            let first = try await a.value
            XCTAssertTrue(first)
            await gateB.release(true)
            let second = try await b.value
            XCTAssertFalse(second)
        } else {
            await gateB.release(true)
            let first = try await b.value
            XCTAssertTrue(first)
            await gateA.release(true)
            let second = try await a.value
            XCTAssertFalse(second)
        }
        let after = await budget.remaining()
        XCTAssertEqual(after, firstA ? 20 : 30)
    }

    func testACompletesFirst() async throws { try await assertCompetingApprovals(firstA: true) }
    func testBCompletesFirst() async throws { try await assertCompetingApprovals(firstA: false) }

    func testCancellationWhileValidationSuspendedDoesNotDebit() async throws {
        let budget = try ApprovalBudget(available: 100)
        let entered = expectation(description: "validation suspended")
        let gate = ApprovalGate(entered: entered)
        let request = Task { try await budget.approve(amount: 80) { await gate.validate() } }
        await fulfillment(of: [entered], timeout: 3)
        request.cancel()
        await gate.release(true) // validator deliberately ignores cancellation
        do { _ = try await request.value; XCTFail("cancelled request committed or returned normally") }
        catch { XCTAssertTrue(error is CancellationError) }
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 100)
    }

    func testRejectedAndThrowingValidationDoNotDebit() async throws {
        let budget = try ApprovalBudget(available: 100)
        let refused = try await budget.approve(amount: 10) { false }
        XCTAssertFalse(refused)
        do { _ = try await budget.approve(amount: 10) { throw FixtureError.rejected }; XCTFail("expected error") }
        catch { XCTAssertEqual(error as? FixtureError, .rejected) }
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 100)
    }

    func testInvalidAndInsufficientAmountsNeverValidate() async throws {
        XCTAssertThrowsError(try ApprovalBudget(available: -1)) { XCTAssertEqual($0 as? ApprovalBudgetError, .negativeOpeningBudget) }
        let budget = try ApprovalBudget(available: 10)
        let counter = ValidationCounter()
        for amount in [Int64(0), -1] {
            do { _ = try await budget.approve(amount: amount) { await counter.record() }; XCTFail("invalid amount accepted") }
            catch { XCTAssertEqual(error as? ApprovalBudgetError, .nonpositiveAmount) }
        }
        let refused = try await budget.approve(amount: 11) { await counter.record() }
        XCTAssertFalse(refused)
        let calls = await counter.calls()
        XCTAssertEqual(calls, 0)
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 10)
    }

    func testExactBudgetAtIntegerLimit() async throws {
        let budget = try ApprovalBudget(available: .max)
        let approved = try await budget.approve(amount: .max) { true }
        XCTAssertTrue(approved)
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 0)
    }
}
