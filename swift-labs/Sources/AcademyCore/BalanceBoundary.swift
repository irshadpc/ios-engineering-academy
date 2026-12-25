import Foundation

// The caller supplies an account identifier. Only the service can authorize it.
public protocol BalanceReading: Sendable {
    func balance(accountID: String) async throws -> Money
}

public struct BalanceUseCase: Sendable {
    private let reader: any BalanceReading
    public init(reader: any BalanceReading) { self.reader = reader }
    public func load(accountID: String) async throws -> Money {
        // TODO: validate nonblank account ID; forward exact ID and propagate errors.
        throw BalanceReadError.notImplemented
    }
}

// The real transport can later be implemented with URLSession; the exercise
// deliberately has no live credentials, URLs, network calls or retry policy.
public struct BalanceResponse: Sendable {
    public let status: Int
    public let body: Data
    public init(status: Int, body: Data) { self.status = status; self.body = body }
}

public protocol BalanceTransport: Sendable {
    func fetchBalance(accountID: String) async throws -> BalanceResponse
}

public enum BalanceReadError: Error, Equatable, Sendable {
    case invalidAccount, unauthorized, forbidden, unexpectedStatus(Int), invalidPayload, notImplemented
}

public struct BalanceHTTPAdapter: BalanceReading {
    private let transport: any BalanceTransport
    public init(transport: any BalanceTransport) { self.transport = transport }
    public func balance(accountID: String) async throws -> Money {
        // TODO: preserve transport errors; map 401/403 before decoding;
        // accept only HTTP 200 with a valid INR minor-unit payload.
        throw BalanceReadError.notImplemented
    }
}
