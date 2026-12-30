/// Fictional local budget; validation must be side-effect-free (not remote payment execution).
public enum ApprovalBudgetError: Error, Equatable, Sendable {
    case negativeOpeningBudget
    case nonpositiveAmount
}

public actor ApprovalBudget {
    private var available: Int64

    public init(available: Int64) throws {
        guard available >= 0 else { throw ApprovalBudgetError.negativeOpeningBudget }
        self.available = available
    }

    public func remaining() -> Int64 { available }

    /// Returns false for insufficient budget or rejected validation. Propagates validator errors.
    public func approve(
        amount: Int64,
        validate: @Sendable () async throws -> Bool
    ) async throws -> Bool {
        guard amount > 0 else { throw ApprovalBudgetError.nonpositiveAmount }
        try Task.checkCancellation()
        guard available >= amount else { return false }
        guard try await validate() else { return false }
        // Actor methods are reentrant across await. Revalidate cancellation and the
        // mutable invariant after validation, in the same non-suspending actor turn
        // as the debit, so a stale pre-await approval cannot overspend or commit late.
        try Task.checkCancellation()
        guard available >= amount else { return false }
        let (next, overflow) = available.subtractingReportingOverflow(amount)
        guard !overflow else { return false }
        available = next
        return true
    }
}
