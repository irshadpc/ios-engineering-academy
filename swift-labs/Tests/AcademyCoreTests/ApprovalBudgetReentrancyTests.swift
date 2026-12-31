import XCTest
@testable import AcademyCore

private actor ReentrancyGate {
    private let entered: XCTestExpectation
    private var waiter: CheckedContinuation<Bool, Never>?
    init(_ entered: XCTestExpectation) { self.entered = entered }
    func validate() async -> Bool {
        entered.fulfill()
        return await withCheckedContinuation { waiter = $0 }
    }
    func release() { waiter?.resume(returning: true); waiter = nil }
}

final class ApprovalBudgetReentrancyTests: XCTestCase, @unchecked Sendable {
    func testCancellationAfterSuspendedValidationDoesNotDebit() async throws {
        let budget = try ApprovalBudget(available: 100)
        let entered = expectation(description: "validator entered")
        let gate = ReentrancyGate(entered)
        let task = Task { try await budget.approve(amount: 80) { await gate.validate() } }
        await fulfillment(of: [entered], timeout: 3)
        task.cancel()
        await gate.release()
        do { _ = try await task.value; XCTFail("cancelled request must not commit") }
        catch { XCTAssertTrue(error is CancellationError) }
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 100)
    }

    func testCompetingApprovalsRecheckAfterReentrancy() async throws {
        let budget = try ApprovalBudget(available: 100)
        let enteredA = expectation(description: "A entered")
        let enteredB = expectation(description: "B entered")
        let gateA = ReentrancyGate(enteredA)
        let gateB = ReentrancyGate(enteredB)
        let a = Task { try await budget.approve(amount: 80) { await gateA.validate() } }
        await fulfillment(of: [enteredA], timeout: 3)
        let b = Task { try await budget.approve(amount: 70) { await gateB.validate() } }
        await fulfillment(of: [enteredB], timeout: 3)
        await gateA.release()
        let first = try await a.value
        XCTAssertTrue(first)
        await gateB.release()
        let second = try await b.value
        XCTAssertFalse(second)
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 20)
    }

    func testValidationRejectionLeavesBudgetUnchanged() async throws {
        let budget = try ApprovalBudget(available: 100)
        let approved = try await budget.approve(amount: 20) { false }
        XCTAssertFalse(approved)
        let remaining = await budget.remaining()
        XCTAssertEqual(remaining, 100)
    }
}
