import Foundation

public protocol BalanceReading: Sendable {
    func balance(accountID: String) async throws -> Money
}

public struct BalanceUseCase: Sendable {
    private let reader: any BalanceReading
    public init(reader: any BalanceReading) { self.reader = reader }
    public func load(accountID: String) async throws -> Money {
        guard !accountID.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw BalanceReadError.invalidAccount
        }
        return try await reader.balance(accountID: accountID)
    }
}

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
    private struct Payload: Decodable {
        let minor: Int64
        let currency: String
    }
    private let transport: any BalanceTransport
    public init(transport: any BalanceTransport) { self.transport = transport }
    public func balance(accountID: String) async throws -> Money {
        let response = try await transport.fetchBalance(accountID: accountID)
        switch response.status {
        case 401: throw BalanceReadError.unauthorized
        case 403: throw BalanceReadError.forbidden
        case 200: break
        default: throw BalanceReadError.unexpectedStatus(response.status)
        }
        guard let payload = try? JSONDecoder().decode(Payload.self, from: response.body),
              payload.currency == "INR" else {
            throw BalanceReadError.invalidPayload
        }
        return Money(minor: payload.minor, currency: payload.currency)
    }
}
