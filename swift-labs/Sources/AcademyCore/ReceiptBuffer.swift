/// Synthetic receipt data. No currency validation, authorization or persistence implied.
public struct ReceiptLine: Equatable {
    public let id: String
    public var minor: Int64

    public init(id: String, minor: Int64) {
        self.id = id
        self.minor = minor
    }
}

public enum ReceiptBufferError: Error, Equatable { case indexOutOfBounds }

/// Exercise: value-semantic wrapper over private reference storage. Not a Sendable type.
public struct ReceiptBuffer {
    private final class Storage {
        var lines: [ReceiptLine]
        init(_ lines: [ReceiptLine]) { self.lines = lines }
    }

    private var storage: Storage

    public init(_ lines: [ReceiptLine] = []) { storage = Storage(lines) }
    public var lines: [ReceiptLine] { storage.lines }
    public var count: Int { storage.lines.count }

    // Internal test-only identity; never expose the mutable storage reference.
    var storageIdentity: ObjectIdentifier { ObjectIdentifier(storage) }

    private mutating func ensureUniqueStorage() {
        if !isKnownUniquelyReferenced(&storage) {
            storage = Storage(storage.lines)
        }
    }

    public mutating func append(_ line: ReceiptLine) {
        ensureUniqueStorage()
        storage.lines.append(line)
    }

    public mutating func replace(at index: Int, with line: ReceiptLine) throws {
        guard storage.lines.indices.contains(index) else { throw ReceiptBufferError.indexOutOfBounds }
        ensureUniqueStorage()
        storage.lines[index] = line
    }

    /// Removes one element while preserving value semantics across shared snapshots.
    /// Invalid indices are rejected before copy-on-write detaches storage.
    @discardableResult
    public mutating func remove(at index: Int) throws -> ReceiptLine {
        guard storage.lines.indices.contains(index) else { throw ReceiptBufferError.indexOutOfBounds }
        ensureUniqueStorage()
        return storage.lines.remove(at: index)
    }

    @discardableResult
    public mutating func removeLast() -> ReceiptLine? {
        guard !storage.lines.isEmpty else { return nil }
        ensureUniqueStorage()
        return storage.lines.removeLast()
    }
}
