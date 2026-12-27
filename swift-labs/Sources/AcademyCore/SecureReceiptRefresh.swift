import Foundation

/// Outputs a secure-storage adapter can distinguish; not actual Security.framework status codes.
public enum ReceiptCredentialRead: Equatable {
    case temporarilyUnavailable, missing, available(Data)
}
public protocol ReceiptCredentialReading {
    func read() throws -> ReceiptCredentialRead
}
public enum ReceiptServerDecision { case allowed, denied }
public protocol ReceiptRefreshService {
    func refresh(credential: Data) throws -> ReceiptServerDecision
}
public enum SecureReceiptResult: Equatable {
    case deferred, signInRequired, denied, refreshed
}
public enum SecureReceiptError: Error, Equatable {
    case invalidCredential, notImplemented
}

/// Synchronous orchestration exercise with injected ports. Not a Keychain implementation.
public struct SecureReceiptRefresh {
    private let store: any ReceiptCredentialReading
    private let service: any ReceiptRefreshService
    public init(store: any ReceiptCredentialReading, service: any ReceiptRefreshService) {
        self.store = store
        self.service = service
    }

    public func run() throws -> SecureReceiptResult {
        // TODO: read afresh every time. Defer locked access, request sign-in for
        // missing credentials, reject empty data and propagate unexpected errors.
        // Only a nonempty available credential permits one attempted server read.
        // A denied server decision is not a successful refresh.
        throw SecureReceiptError.notImplemented
    }
}
