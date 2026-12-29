import XCTest

private struct Receipt { let id: Int }
private struct Refund { let id: Int }
private enum RowError: Error { case invalidID }

private protocol Importer {
    associatedtype Record
    func decode(_ row: String) throws -> Record
}

private protocol Writer {
    associatedtype Record
    mutating func save(_ batch: [Record])
}

private struct ReceiptDecoder: Importer {
    func decode(_ row: String) throws -> Receipt {
        guard let id = Int(row) else { throw RowError.invalidID }
        return Receipt(id: id)
    }
}

private struct Inbox<Record>: Writer {
    var saved: [Record] = []
    mutating func save(_ batch: [Record]) { saved.append(contentsOf: batch) }
}

private func ingest<I: Importer, W: Writer>(_ rows: [String], using source: I,
                                             into destination: inout W) throws
where I.Record == W.Record {
    let records = try rows.map(source.decode)
    destination.save(records)
}

#if MISMATCH
private func invalidPair() throws {
    var refunds = Inbox<Refund>()
    try ingest(["17", "bad"], using: ReceiptDecoder(), into: &refunds)
}
#endif

final class RecordImportTests: XCTestCase {
    func testPreservesOrder() throws {
        var inbox = Inbox<Receipt>()
        try ingest(["17", "42"], using: ReceiptDecoder(), into: &inbox)
        XCTAssertEqual(inbox.saved.map(\.id), [17, 42])
    }

    func testInvalidSecondRowPreservesEarlierBatch() throws {
        var inbox = Inbox<Receipt>()
        try ingest(["9"], using: ReceiptDecoder(), into: &inbox)
        XCTAssertThrowsError(try ingest(["17", "bad"], using: ReceiptDecoder(), into: &inbox)) {
            XCTAssertEqual($0 as? RowError, .invalidID)
        }
        XCTAssertEqual(inbox.saved.map(\.id), [9])
    }
}
