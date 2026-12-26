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
        let accepted = try await validate()
        try Task.checkCancellation()
        // No suspension between this fresh check and the mutation. Because amount is positive
        // and available >= amount >= 1, subtraction is safe and preserves nonnegative budget.
        guard accepted, available >= amount else { return false }
        available -= amount
        return true
    }
}
