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
        // TODO: permit at most one retry, only for URLError.timedOut.
        // Preserve the exact account ID, propagate HTTP responses unchanged and
        // honor cancellation before an attempt, after transport and after waiting.
        return try await upstream.fetchBalance(accountID: accountID)
    }
}
