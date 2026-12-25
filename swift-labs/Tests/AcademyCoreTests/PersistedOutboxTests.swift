import Foundation
import XCTest
@testable import AcademyCore

final class PersistedOutboxTests: XCTestCase, @unchecked Sendable {
    private func directory() throws -> URL {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: false)
        return dir
    }

    func testPersistedOutboxRestartAndReceipt() async throws {
        let dir = try directory()
        defer { try? FileManager.default.removeItem(at: dir) }
        let file = dir.appendingPathComponent("outbox.json")
        let a = Transaction(id: "A", cents: 100)
        let b = Transaction(id: "B", cents: 200)
        do {
            let writer = try PersistedOutbox(file: file)
            try await writer.enqueue(b)
            try await writer.enqueue(a)
            try await writer.enqueue(a)
            let pending = await writer.pending()
            XCTAssertEqual(pending, [a, b])
        }
        // Model app termination after remote commit but before local receipt.
        // The fake server is external to the writer and deduplicates by ID.
        var server: [String: Int64] = [a.id: a.cents]
        do {
            let reopened = try PersistedOutbox(file: file)
            let pending = await reopened.pending()
            XCTAssertEqual(pending, [a, b])
            // Reconcile A only; unrelated B remains pending.
            if let recovered = pending.first(where: { $0.id == a.id }) {
                if server[recovered.id] == nil { server[recovered.id] = recovered.cents }
                XCTAssertEqual(server[recovered.id], a.cents)
                try await reopened.acknowledge(recovered)
                try await reopened.acknowledge(recovered)
            }
            XCTAssertEqual(server.count, 1)
        }
        let reopened = try PersistedOutbox(file: file)
        try await reopened.enqueue(a) // Do not revive a confirmed intent.
        let pending = await reopened.pending()
        let confirmed = await reopened.confirmed()
        XCTAssertEqual(pending, [b])
        XCTAssertEqual(confirmed, [a])
        do { try await reopened.enqueue(.init(id: a.id, cents: a.cents + 1)); XCTFail("confirmed identity accepted conflicting payload") }
        catch { XCTAssertEqual(error as? LedgerError, .conflictingID) }
    }

    func testPersistedOutboxConflictsDoNotChangeBytes() async throws {
        let dir = try directory()
        defer { try? FileManager.default.removeItem(at: dir) }
        let file = dir.appendingPathComponent("outbox.json")
        let writer = try PersistedOutbox(file: file)
        let a = Transaction(id: "A", cents: 100)
        let conflict = Transaction(id: "A", cents: 999)
        try await writer.enqueue(a)
        // Keep the starter failure as an assertion, not an accidental file-read error.
        guard FileManager.default.fileExists(atPath: file.path) else {
            XCTFail("enqueue must persist a snapshot")
            return
        }
        let bytes = try Data(contentsOf: file)
        do { try await writer.enqueue(conflict); XCTFail("conflicting enqueue accepted") }
        catch { XCTAssertEqual(error as? LedgerError, .conflictingID) }
        do { try await writer.acknowledge(conflict); XCTFail("conflicting receipt accepted") }
        catch { XCTAssertEqual(error as? LedgerError, .conflictingID) }
        do { try await writer.acknowledge(.init(id: "missing", cents: 1)); XCTFail("unknown receipt accepted") }
        catch { XCTAssertEqual(error as? PersistedOutboxError, .unknownReceipt) }
        do { try await writer.enqueue(.init(id: "  ", cents: 1)); XCTFail("blank ID accepted") }
        catch { XCTAssertEqual(error as? LedgerError, .emptyID) }
        XCTAssertEqual(try Data(contentsOf: file), bytes)
        let pending = await writer.pending()
        XCTAssertEqual(pending, [a])
    }

    func testPersistedOutboxWriteFailureDoesNotPublishCandidate() async throws {
        let dir = try directory()
        defer { try? FileManager.default.removeItem(at: dir) }
        let file = dir.appendingPathComponent("outbox.json")
        let writer = try PersistedOutbox(file: file)
        try FileManager.default.removeItem(at: dir)
        do { try await writer.enqueue(.init(id: "A", cents: 100)); XCTFail("write unexpectedly succeeded") }
        catch { /* Missing parent is a deterministic write failure. */ }
        let pending = await writer.pending()
        XCTAssertEqual(pending, [])
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: false)
        let a = Transaction(id: "A", cents: 100)
        try await writer.enqueue(a)
        // Remove the directory after the pending record has been published.
        try FileManager.default.removeItem(at: dir)
        do { try await writer.acknowledge(a); XCTFail("receipt write unexpectedly succeeded") }
        catch { /* Failure must leave the pending record available in memory. */ }
        let stillPending = await writer.pending()
        let confirmed = await writer.confirmed()
        XCTAssertEqual(stillPending, [a])
        XCTAssertEqual(confirmed, [])
    }

    func testPersistedOutboxRejectsCorruptAndUnknownVersion() throws {
        let dir = try directory()
        defer { try? FileManager.default.removeItem(at: dir) }
        let file = dir.appendingPathComponent("outbox.json")
        for text in ["not JSON", #"{"version":2,"records":[]}"#, #"{"version":1,"records":[{"id":"A","cents":1,"confirmed":false},{"id":"A","cents":2,"confirmed":true}]}"#] {
            let bytes = Data(text.utf8)
            try bytes.write(to: file, options: .atomic)
            XCTAssertThrowsError(try PersistedOutbox(file: file))
            XCTAssertEqual(try Data(contentsOf: file), bytes)
        }
    }
}
