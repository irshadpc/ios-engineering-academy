/// Synthetic receipt identity is assigned by the domain, never by a list position.
public struct DraftReceipt: Identifiable, Equatable {
    public let id: String
    public var title: String

    public init(id: String, title: String) {
        self.id = id
        self.title = title
    }
}

/// Portable feature state, not a SwiftUI rendering or persistence implementation.
/// A filter changes visibility only; replacing the complete snapshot can remove identities.
public struct ReceiptDrafts {
    public private(set) var receipts: [DraftReceipt] = []
    private var drafts: [Int: String] = [:]

    public init() {}

    /// Reject ambiguous snapshots without modifying the previous state.
    @discardableResult
    public mutating func replaceReceipts(_ snapshot: [DraftReceipt]) -> Bool {
        guard Set(snapshot.map(\.id)).count == snapshot.count else { return false }
        receipts = snapshot
        // TODO: reconcile draft lifetime by stable identity, not current position.
        drafts = drafts.filter { $0.key < snapshot.count }
        return true
    }

    /// Return false when a stale editor targets a receipt that no longer exists.
    @discardableResult
    public mutating func edit(_ text: String, for id: String) -> Bool {
        guard let index = receipts.firstIndex(where: { $0.id == id }) else { return false }
        // TODO: store drafts by stable identity.
        drafts[index] = text
        return true
    }

    public func draft(for id: String) -> String? {
        guard let index = receipts.firstIndex(where: { $0.id == id }) else { return nil }
        return drafts[index]
    }

    /// Visibility is a read-only projection, not a new source snapshot.
    public func visibleReceipts(matching query: String) -> [DraftReceipt] {
        guard !query.isEmpty else { return receipts }
        return receipts.filter { $0.title.lowercased().contains(query.lowercased()) }
    }
}
