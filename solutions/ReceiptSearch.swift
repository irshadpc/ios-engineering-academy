public struct ReceiptSearchSnapshot: Equatable, Sendable {
    public let query: String
    public let receiptIDs: [String]
}
public enum ReceiptSearchError: Error, Equatable, Sendable { case generationExhausted }

/// Synthetic search state, independent of UI and actual network.
public actor ReceiptSearchCoordinator {
    private var generation: UInt64 = 0
    private var visible: ReceiptSearchSnapshot?
    public init() {}
    public func snapshot() -> ReceiptSearchSnapshot? { visible }

    /// True means published; false means superseded. Loader errors propagate.
    public func search(query: String, load: @Sendable (String) async throws -> [String]) async throws -> Bool {
        try Task.checkCancellation()
        let (started, overflow) = generation.addingReportingOverflow(1)
        guard !overflow else { throw ReceiptSearchError.generationExhausted }
        generation = started
        let ids = try await load(query)
        try Task.checkCancellation()
        // Revalidate the start identity after suspension; no await before commit.
        guard generation == started else { return false }
        visible = ReceiptSearchSnapshot(query: query, receiptIDs: ids)
        return true
    }
}
