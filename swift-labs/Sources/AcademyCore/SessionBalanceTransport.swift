import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public enum SessionBalanceError: Error, Equatable, Sendable {
    case invalidEndpoint, invalidAccount, nonHTTPResponse, notImplemented
}

/// An exercise transport; no credentials, retry policy or production endpoint.
@available(macOS 12.0, iOS 15.0, *)
public struct SessionBalanceTransport: BalanceTransport {
    private let endpoint: URL
    private let session: URLSession
    public init(endpoint: URL, session: URLSession) {
        self.endpoint = endpoint
        self.session = session
    }

    public func fetchBalance(accountID: String) async throws -> BalanceResponse {
        // TODO: validate HTTPS endpoint (no user info, fragment or accountID query);
        // reject blank account ID, use URLComponents to add one accountID query item;
        // issue GET with Accept: application/json through the injected session.
        // Require HTTPURLResponse; return status and bytes without decoding.
        // Propagate transport errors and cancellation without retry.
        throw SessionBalanceError.notImplemented
    }
}
