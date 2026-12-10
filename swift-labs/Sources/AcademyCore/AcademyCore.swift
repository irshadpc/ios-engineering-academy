import Foundation

public struct Transaction: Equatable, Sendable {
    public let id: String
    public let cents: Int64
    public init(id: String, cents: Int64) { self.id = id; self.cents = cents }
}
public enum LedgerError: Error, Equatable { case emptyID, conflictingID, overflow }
public struct Ledger: Sendable {
    public private(set) var balance: Int64 = 0
    private var entries: [String: Int64] = [:]
    public init() {}
    public mutating func apply(_ transaction: Transaction) throws {
        // TODO: validate nonblank ID; deduplicate identical events; reject conflicts;
        // compute checked addition before mutation. Do not partially mutate on failure.
    }
}

public actor PendingOutbox {
    private var pending: [String: Transaction] = [:]
    public init() {}
    public func enqueue(_ transaction: Transaction) throws {
        // TODO: preserve the first payload; reject a conflicting ID.
    }
    public func snapshot() -> [Transaction] { [] } // TODO: stable order by ID
    public func acknowledge(id: String) { /* TODO: remove only this ID */ }
}

public enum HTTPDecision: Equatable, Sendable { case success, unauthorized, retry, terminal }
public func classify(status: Int, safeToRetry: Bool) -> HTTPDecision {
    // TODO: 2xx success, 401 unauthorized, 429/503 retry only when safe, otherwise terminal.
    .terminal
}

public enum MoneyError: Error, Equatable { case currencyMismatch, overflow }
public struct Money: Equatable, Sendable {
    public let minor: Int64
    public let currency: String
    public init(minor: Int64, currency: String) { self.minor = minor; self.currency = currency }
    // Inputs assumed already validated against an explicit currency/scale policy.
    public func adding(_ other: Money) throws -> Money {
        // TODO: check currency and overflow before returning a new value.
        self
    }
}
public final class Owner {
    private var callback: (() -> Void)?
    public private(set) var count = 0
    public init() {}
    public func install() { callback = { self.count += 1 } } // TODO: break cycle
    public func fire() { callback?() }
}
