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
        switch try store.read() {
        case .temporarilyUnavailable:
            return .deferred
        case .missing:
            return .signInRequired
        case .available(let credential):
            guard !credential.isEmpty else { throw SecureReceiptError.invalidCredential }
            switch try service.refresh(credential: credential) {
            case .allowed: return .refreshed
            case .denied: return .denied
            }
        }
    }
}
