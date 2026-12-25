import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import AcademyCore

// Stateless protocol fixture: the request itself selects the response.
// Intercept all requests for this private session, including malformed ones.
private final class BalanceURLFixture: URLProtocol, @unchecked Sendable {
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        guard let url = request.url,
              url.scheme == "https", url.host == "academy.invalid",
              request.httpMethod == "GET",
              request.value(forHTTPHeaderField: "Accept") == "application/json",
              let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems,
              items.filter({ $0.name == "accountID" }).map(\.value) == ["A& B?#+"] else {
            client?.urlProtocol(self, didFailWithError: URLError(.badURL))
            return
        }
        if url.path == "/timeout" {
            client?.urlProtocol(self, didFailWithError: URLError(.timedOut))
            return
        }
        if url.path == "/cancelled" {
            client?.urlProtocol(self, didFailWithError: URLError(.cancelled))
            return
        }
        let status = url.path == "/denied" ? 403 : (url.path == "/success" && items.contains(URLQueryItem(name: "fixture", value: "1")) ? 200 : 400)
        let body = status == 200 ? #"{"minor":12500,"currency":"INR"}"# : "not JSON"
        guard let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: ["Content-Type":"application/json"]) else {
            client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
            return
        }
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(body.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
    override func stopLoading() {}
}

@available(macOS 12.0, iOS 15.0, *)
final class SessionBalanceTransportTests: XCTestCase, @unchecked Sendable {
    private func session() -> URLSession {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [BalanceURLFixture.self]
        return URLSession(configuration: configuration)
    }
    private let account = "A& B?#+"

    func testURLSessionBuildsEncodedGETAndPreservesQuery() async {
        let session = session()
        defer { session.invalidateAndCancel() }
        let transport = SessionBalanceTransport(endpoint: URL(string: "https://academy.invalid/success?fixture=1")!, session: session)
        do {
            let result = try await transport.fetchBalance(accountID: account)
            XCTAssertEqual(result.status, 200)
            XCTAssertEqual(result.body, Data(#"{"minor":12500,"currency":"INR"}"#.utf8))
        } catch { XCTFail("Expected HTTP response, got \(error)") }
    }

    func testHTTPFailureIsResponseAndAdapterMapsStatusBeforeBody() async {
        let session = session()
        defer { session.invalidateAndCancel() }
        let transport = SessionBalanceTransport(endpoint: URL(string: "https://academy.invalid/denied")!, session: session)
        do {
            let result = try await transport.fetchBalance(accountID: account)
            XCTAssertEqual(result.status, 403)
            XCTAssertEqual(result.body, Data("not JSON".utf8))
        } catch { XCTFail("403 should remain an HTTP response, got \(error)") }
        let reader = BalanceHTTPAdapter(transport: transport)
        do { _ = try await reader.balance(accountID: account); XCTFail("403 returned a balance") }
        catch { XCTAssertEqual(error as? BalanceReadError, .forbidden) }
    }

    func testInjectedTransportAndCancellationErrorsPropagate() async {
        let session = session()
        defer { session.invalidateAndCancel() }
        for (path, expected) in [("timeout", URLError.Code.timedOut), ("cancelled", .cancelled)] {
            let transport = SessionBalanceTransport(endpoint: URL(string: "https://academy.invalid/\(path)")!, session: session)
            do { _ = try await transport.fetchBalance(accountID: account); XCTFail("Expected transport error") }
            catch { XCTAssertEqual((error as? URLError)?.code, expected) }
        }
    }

    func testInvalidEndpointAndBlankAccountFailBeforeSession() async {
        let session = session()
        defer { session.invalidateAndCancel() }
        for endpoint in ["http://academy.invalid/success","https://user:secret@academy.invalid/success","https://academy.invalid/success#fragment","https://academy.invalid/success?accountID=other"] {
            let transport = SessionBalanceTransport(endpoint: URL(string: endpoint)!, session: session)
            do { _ = try await transport.fetchBalance(accountID: account); XCTFail("Invalid endpoint accepted") }
            catch { XCTAssertEqual(error as? SessionBalanceError, .invalidEndpoint) }
        }
        let transport = SessionBalanceTransport(endpoint: URL(string: "https://academy.invalid/success")!, session: session)
        do { _ = try await transport.fetchBalance(accountID: " \n"); XCTFail("Blank account accepted") }
        catch { XCTAssertEqual(error as? SessionBalanceError, .invalidAccount) }
    }
}
