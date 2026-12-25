import Foundation
import XCTest
@testable import AcademyCore

private enum FixtureError: Error, Equatable, Sendable { case timeout }

private actor FixtureReader: BalanceReading {
    private let result: Result<Money, FixtureError>
    private(set) var requested: [String] = []
    init(_ result: Result<Money, FixtureError>) { self.result = result }
    func balance(accountID: String) async throws -> Money {
        requested.append(accountID)
        return try result.get()
    }
}

private actor FixtureTransport: BalanceTransport {
    private let result: Result<BalanceResponse, FixtureError>
    private(set) var requested: [String] = []
    init(_ result: Result<BalanceResponse, FixtureError>) { self.result = result }
    func fetchBalance(accountID: String) async throws -> BalanceResponse {
        requested.append(accountID)
        return try result.get()
    }
}

final class BalanceBoundaryTests: XCTestCase, @unchecked Sendable {
    private func response(_ status: Int, _ text: String) -> BalanceResponse {
        .init(status: status, body: Data(text.utf8))
    }

    func testUseCaseInjectsReaderAndValidatesAccount() async {
        let value = Money(minor: 12500, currency: "INR")
        let reader = FixtureReader(.success(value))
        let useCase = BalanceUseCase(reader: reader)
        do {
            let loaded = try await useCase.load(accountID: " A-17 ")
            XCTAssertEqual(loaded, value)
        } catch { XCTFail("Expected fixture balance, got \(error)") }
        do { _ = try await useCase.load(accountID: " \n"); XCTFail("Blank account accepted") }
        catch { XCTAssertEqual(error as? BalanceReadError, .invalidAccount) }
        let requested = await reader.requested
        XCTAssertEqual(requested, [" A-17 "])
    }

    func testCompositionCanSwapReaderWithoutChangingUseCase() async {
        let fake = FixtureReader(.success(.init(minor: -25, currency: "INR")))
        let transport = FixtureTransport(.success(response(200, #"{"minor":-25,"currency":"INR"}"#)))
        let adapters: [any BalanceReading] = [fake, BalanceHTTPAdapter(transport: transport)]
        for reader in adapters {
            do {
                let loaded = try await BalanceUseCase(reader: reader).load(accountID: "A-17")
                XCTAssertEqual(loaded, Money(minor: -25, currency: "INR"))
            } catch { XCTFail("Expected same domain value, got \(error)") }
        }
        let requests = await transport.requested
        XCTAssertEqual(requests, ["A-17"])
    }

    func testAdapterRejectsStatusBeforeDecoding() async {
        let cases: [(Int, BalanceReadError)] = [(401,.unauthorized),(403,.forbidden),(204,.unexpectedStatus(204)),(503,.unexpectedStatus(503))]
        for (status, expected) in cases {
            for body in [#"{"minor":12500,"currency":"INR"}"#, "not JSON"] {
                let transport = FixtureTransport(.success(response(status, body)))
                let adapter = BalanceHTTPAdapter(transport: transport)
                do { _ = try await adapter.balance(accountID: "A-17"); XCTFail("Non-200 status returned balance") }
                catch { XCTAssertEqual(error as? BalanceReadError, expected) }
            }
        }
    }

    func testAdapterRejectsInvalidPayloadWithoutFabricatingBalance() async {
        for text in ["not JSON", #"{"minor":1.5,"currency":"INR"}"#, #"{"minor":12,"currency":"USD"}"#, #"{"currency":"INR"}"#, #"{"minor":9223372036854775808,"currency":"INR"}"#] {
            let transport = FixtureTransport(.success(response(200, text)))
            let adapter = BalanceHTTPAdapter(transport: transport)
            do { _ = try await adapter.balance(accountID: "A-17"); XCTFail("Invalid payload accepted") }
            catch { XCTAssertEqual(error as? BalanceReadError, .invalidPayload) }
        }
    }

    func testTransportAndPortErrorsReachConsumerUnchanged() async {
        let transport = FixtureTransport(.failure(.timeout))
        let direct = FixtureReader(.failure(.timeout))
        let readers: [any BalanceReading] = [direct, BalanceHTTPAdapter(transport: transport)]
        for reader in readers {
            do { _ = try await BalanceUseCase(reader: reader).load(accountID: "A-17"); XCTFail("Timeout must not become a balance") }
            catch { XCTAssertEqual(error as? FixtureError, .timeout) }
        }
    }
}
