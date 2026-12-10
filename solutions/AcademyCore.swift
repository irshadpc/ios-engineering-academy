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
        guard !transaction.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { throw LedgerError.emptyID }
        if let previous = entries[transaction.id] {
            guard previous == transaction.cents else { throw LedgerError.conflictingID }
            return
        }
        let (next, overflow) = balance.addingReportingOverflow(transaction.cents)
        guard !overflow else { throw LedgerError.overflow }
        entries[transaction.id] = transaction.cents
        balance = next
    }
}

public actor PendingOutbox {
    private var pending: [String: Transaction] = [:]
    public init() {}
    public func enqueue(_ transaction: Transaction) throws {
        if let previous = pending[transaction.id] {
            guard previous == transaction else { throw LedgerError.conflictingID }
            return
        }
        pending[transaction.id] = transaction
    }
    public func snapshot() -> [Transaction] { pending.values.sorted { $0.id < $1.id } }
    public func acknowledge(id: String) { pending.removeValue(forKey: id) }
}

public enum HTTPDecision: Equatable, Sendable { case success, unauthorized, retry, terminal }
public func classify(status: Int, safeToRetry: Bool) -> HTTPDecision {
    switch status {
    case 200...299: .success
    case 401: .unauthorized
    case 429, 503: safeToRetry ? .retry : .terminal
    default: .terminal
    }
}

public enum MoneyError: Error, Equatable { case currencyMismatch, overflow }
public struct Money: Equatable, Sendable {
    public let minor: Int64
    public let currency: String
    public init(minor: Int64, currency: String) { self.minor = minor; self.currency = currency }
    // Inputs assumed already validated against an explicit currency/scale policy.
    public func adding(_ other: Money) throws -> Money {
        guard currency == other.currency else { throw MoneyError.currencyMismatch }
        let (value, overflow) = minor.addingReportingOverflow(other.minor)
        guard !overflow else { throw MoneyError.overflow }
        return Money(minor: value, currency: currency)
    }
}
public final class Owner {
    private var callback: (() -> Void)?
    public private(set) var count = 0
    public init() {}
    public func install() { callback = { [weak self] in self?.count += 1 } }
    public func fire() { callback?() }
}
