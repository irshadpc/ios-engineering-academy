import Foundation
import XCTest

private enum ReadFailure: Error { case timeout, expired, unknown }
private enum HistoryScreen: Equatable {
    case empty, rows([Int]), unavailable, formatError, signIn
}

private struct HistoryService {
    let fetch: () throws -> Data

    private func read() throws -> [Int] {
        try JSONDecoder().decode([Int].self, from: fetch())
    }

    func fallback() -> [Int] { (try? read()) ?? [] }

    func load() throws -> HistoryScreen {
        var retried = false
        while true {
            do {
                let ids = try read()
                return ids.isEmpty ? .empty : .rows(ids)
            } catch ReadFailure.timeout {
                if retried { return .unavailable }
                retried = true
            } catch ReadFailure.expired {
                return .signIn
            } catch is DecodingError {
                return .formatError
            }
        }
    }
}

final class HistoryServiceTests: XCTestCase {
    func testTimeoutThenSuccessUsesExactlyTwoReads() throws {
        var reads = 0
        let service = HistoryService {
            reads += 1
            if reads == 1 { throw ReadFailure.timeout }
            return Data("[17]".utf8)
        }
        XCTAssertEqual(try service.load(), .rows([17]))
        XCTAssertEqual(reads, 2)
    }

    func testTimeoutBudgetAndExpiredSession() throws {
        for failure in [ReadFailure.timeout, .expired] {
            var reads = 0
            let service = HistoryService {
                reads += 1
                if reads > 2 { throw ReadFailure.unknown }
                throw failure
            }
            XCTAssertEqual(try service.load(), failure == .timeout ? .unavailable : .signIn)
            XCTAssertEqual(reads, failure == .timeout ? 2 : 1)
        }
    }

    func testFallbackLosesTheDifferenceBetweenEmptyAndWrongType() throws {
        for json in ["[]", #"["bad"]"#] {
            var reads = 0
            let service = HistoryService { reads += 1; return Data(json.utf8) }
            XCTAssertEqual(service.fallback(), [])
            XCTAssertEqual(reads, 1)
            XCTAssertEqual(try service.load(), json == "[]" ? .empty : .formatError)
            XCTAssertEqual(reads, 2)
        }
    }

    func testUnrecognizedFailurePropagates() {
        let service = HistoryService { throw ReadFailure.unknown }
        XCTAssertThrowsError(try service.load()) {
            XCTAssertEqual($0 as? ReadFailure, .unknown)
        }
    }
}
