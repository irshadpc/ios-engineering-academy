import Foundation

/// A bounded retry decorator for a read-only balance endpoint.
/// Never wrap payment submission or a transport with its own automatic retry loop.
public struct RetryingBalanceTransport: BalanceTransport {
    private let upstream: any BalanceTransport
    private let waitBeforeRetry: @Sendable () async throws -> Void

    public init(
        upstream: any BalanceTransport,
        waitBeforeRetry: @escaping @Sendable () async throws -> Void
    ) {
        self.upstream = upstream
        self.waitBeforeRetry = waitBeforeRetry
    }

    public func fetchBalance(accountID: String) async throws -> BalanceResponse {
        try Task.checkCancellation()
        do {
            let response = try await upstream.fetchBalance(accountID: accountID)
            try Task.checkCancellation()
            return response
        } catch {
            try Task.checkCancellation()
            guard (error as? URLError)?.code == .timedOut else { throw error }
        }

        // The second attempt is deliberately outside the catch: no recursive retry.
        try await waitBeforeRetry()
        try Task.checkCancellation()
        do {
            let response = try await upstream.fetchBalance(accountID: accountID)
            try Task.checkCancellation()
            return response
        } catch {
            try Task.checkCancellation()
            throw error
        }
    }
}
