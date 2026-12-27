import Foundation
import XCTest
@testable import AcademyCore

private enum FixtureFailure: Error, Equatable { case storage, transport }
private final class CredentialFixture: ReceiptCredentialReading {
    var next: Result<ReceiptCredentialRead, FixtureFailure>
    private(set) var reads = 0
    init(_ next: Result<ReceiptCredentialRead, FixtureFailure>) { self.next = next }
    func read() throws -> ReceiptCredentialRead {
        reads += 1
        return try next.get()
    }
}
private final class RefreshFixture: ReceiptRefreshService {
    var next: Result<ReceiptServerDecision, FixtureFailure>
    private(set) var requests = 0
    private(set) var receivedExpected = false
    private let expected: Data
    init(expected: Data, next: Result<ReceiptServerDecision, FixtureFailure> = .success(.allowed)) {
        self.expected = expected
        self.next = next
    }
    func refresh(credential: Data) throws -> ReceiptServerDecision {
        requests += 1
        receivedExpected = credential == expected
        return try next.get()
    }
}

final class SecureReceiptRefreshTests: XCTestCase {
    private let dummy = Data([0x01, 0x02]) // synthetic bytes, never production credentials

    func testUnavailableAndMissingAreDifferentNoRequestOutcomes() throws {
        for (read, expected) in [(ReceiptCredentialRead.temporarilyUnavailable, SecureReceiptResult.deferred),
                                 (.missing, .signInRequired)] {
            let store = CredentialFixture(.success(read))
            let service = RefreshFixture(expected: dummy)
            let refresh = SecureReceiptRefresh(store: store, service: service)
            XCTAssertEqual(try refresh.run(), expected)
            XCTAssertEqual(store.reads, 1)
            XCTAssertEqual(service.requests, 0)
        }
    }

    func testReadableCredentialDoesNotOverrideServerDenial() throws {
        let store = CredentialFixture(.success(.available(dummy)))
        let service = RefreshFixture(expected: dummy, next: .success(.denied))
        let refresh = SecureReceiptRefresh(store: store, service: service)
        XCTAssertEqual(try refresh.run(), .denied)
        XCTAssertEqual(store.reads, 1)
        XCTAssertEqual(service.requests, 1)
        XCTAssertTrue(service.receivedExpected)
    }

    func testRelockAfterSuccessNeverReusesCachedCredential() throws {
        let store = CredentialFixture(.success(.available(dummy)))
        let service = RefreshFixture(expected: dummy)
        let refresh = SecureReceiptRefresh(store: store, service: service)
        XCTAssertEqual(try refresh.run(), .refreshed)
        store.next = .success(.temporarilyUnavailable)
        XCTAssertEqual(try refresh.run(), .deferred)
        store.next = .success(.missing)
        XCTAssertEqual(try refresh.run(), .signInRequired)
        XCTAssertEqual(store.reads, 3)
        XCTAssertEqual(service.requests, 1)
        XCTAssertTrue(service.receivedExpected)
    }

    func testEmptyAndUnexpectedStorageFailureNeverReachServer() {
        let store = CredentialFixture(.success(.available(Data())))
        let service = RefreshFixture(expected: dummy)
        let refresh = SecureReceiptRefresh(store: store, service: service)
        XCTAssertThrowsError(try refresh.run()) { XCTAssertEqual($0 as? SecureReceiptError, .invalidCredential) }
        store.next = .failure(.storage)
        XCTAssertThrowsError(try refresh.run()) { XCTAssertEqual($0 as? FixtureFailure, .storage) }
        XCTAssertEqual(store.reads, 2)
        XCTAssertEqual(service.requests, 0)
    }

    func testTransportFailurePropagatesWithoutRetry() {
        let store = CredentialFixture(.success(.available(dummy)))
        let service = RefreshFixture(expected: dummy, next: .failure(.transport))
        let refresh = SecureReceiptRefresh(store: store, service: service)
        XCTAssertThrowsError(try refresh.run()) { XCTAssertEqual($0 as? FixtureFailure, .transport) }
        XCTAssertEqual(store.reads, 1)
        XCTAssertEqual(service.requests, 1)
    }
}
