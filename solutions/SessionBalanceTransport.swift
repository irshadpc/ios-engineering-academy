import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public enum SessionBalanceError: Error, Equatable, Sendable {
    case invalidEndpoint, invalidAccount, nonHTTPResponse, notImplemented
}

@available(macOS 12.0, iOS 15.0, *)
public struct SessionBalanceTransport: BalanceTransport {
    private let endpoint: URL
    private let session: URLSession
    public init(endpoint: URL, session: URLSession) {
        self.endpoint = endpoint
        self.session = session
    }

    public func fetchBalance(accountID: String) async throws -> BalanceResponse {
        try Task.checkCancellation()
        guard !accountID.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw SessionBalanceError.invalidAccount
        }
        guard var components = URLComponents(url: endpoint, resolvingAgainstBaseURL: false),
              components.scheme?.lowercased() == "https",
              let host = components.host, !host.isEmpty,
              components.user == nil, components.password == nil, components.fragment == nil,
              !(components.queryItems ?? []).contains(where: { $0.name == "accountID" }) else {
            throw SessionBalanceError.invalidEndpoint
        }
        components.queryItems = (components.queryItems ?? []) + [URLQueryItem(name: "accountID", value: accountID)]
        guard let url = components.url else { throw SessionBalanceError.invalidEndpoint }
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw SessionBalanceError.nonHTTPResponse }
        return BalanceResponse(status: http.statusCode, body: data)
    }
}
