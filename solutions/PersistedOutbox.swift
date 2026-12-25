import Foundation

/// A single-writer, file-backed teaching exercise. Only synthetic payloads.
/// Atomic file replacement is not a guarantee of power-loss durability.
public enum PersistedOutboxError: Error, Equatable {
    case invalidSnapshot, unsupportedVersion, unknownReceipt
}

public actor PersistedOutbox {
    private struct Record: Codable {
        let id: String
        let cents: Int64
        var confirmed: Bool
        var transaction: Transaction { Transaction(id: id, cents: cents) }
    }
    private struct Snapshot: Codable {
        let version: Int
        let records: [Record]
    }
    private let file: URL
    private var records: [String: Record]

    /// The caller owns a private directory and must use only one live writer.
    public init(file: URL) throws {
        self.file = file
        self.records = try Self.load(file)
    }

    private static func load(_ file: URL) throws -> [String: Record] {
        let data: Data
        do {
            data = try Data(contentsOf: file)
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile || error.code == .fileNoSuchFile {
            return [:]
        }
        // Never discard a readable but corrupt or unknown-version snapshot.
        let snapshot = try JSONDecoder().decode(Snapshot.self, from: data)
        guard snapshot.version == 1 else { throw PersistedOutboxError.unsupportedVersion }
        var result: [String: Record] = [:]
        for record in snapshot.records {
            guard !record.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  result[record.id] == nil else { throw PersistedOutboxError.invalidSnapshot }
            result[record.id] = record
        }
        return result
    }

    // No suspension between candidate construction, replacement, and publication.
    private func persist(_ candidate: [String: Record]) throws {
        let snapshot = Snapshot(version: 1, records: candidate.values.sorted { $0.id < $1.id })
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        let bytes = try encoder.encode(snapshot)
        try bytes.write(to: file, options: .atomic)
        records = candidate
    }

    public func enqueue(_ transaction: Transaction) throws {
        guard !transaction.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { throw LedgerError.emptyID }
        if let current = records[transaction.id] {
            guard current.transaction == transaction else { throw LedgerError.conflictingID }
            return // Even a previously confirmed operation is not re-enqueued.
        }
        var candidate = records
        candidate[transaction.id] = Record(id: transaction.id, cents: transaction.cents, confirmed: false)
        try persist(candidate)
    }

    /// Call only after validating an authoritative receipt against the original payload.
    public func acknowledge(_ transaction: Transaction) throws {
        guard var existing = records[transaction.id] else { throw PersistedOutboxError.unknownReceipt }
        guard existing.transaction == transaction else { throw LedgerError.conflictingID }
        guard !existing.confirmed else { return }
        existing.confirmed = true
        var candidate = records
        candidate[transaction.id] = existing
        try persist(candidate)
    }

    public func pending() -> [Transaction] {
        records.values.filter { !$0.confirmed }.sorted { $0.id < $1.id }.map(\.transaction)
    }
    public func confirmed() -> [Transaction] {
        records.values.filter { $0.confirmed }.sorted { $0.id < $1.id }.map(\.transaction)
    }
}
