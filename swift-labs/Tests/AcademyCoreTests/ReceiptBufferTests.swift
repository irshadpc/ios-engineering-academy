import XCTest
@testable import AcademyCore

final class ReceiptBufferTests: XCTestCase {
    private let a = ReceiptLine(id: "a", minor: 1250)
    private let b = ReceiptLine(id: "b", minor: 500)
    private let c = ReceiptLine(id: "c", minor: 250)

    func testAssignmentSharesStorageUntilAppend() {
        let original = ReceiptBuffer([a, b])
        var copy = original
        XCTAssertEqual(original.storageIdentity, copy.storageIdentity)
        copy.append(c)
        XCTAssertNotEqual(original.storageIdentity, copy.storageIdentity)
        XCTAssertEqual(original.lines, [a, b])
        XCTAssertEqual(copy.lines, [a, b, c])
    }

    func testReplaceSeparatesSharedStorage() throws {
        var original = ReceiptBuffer([a, b])
        let snapshot = original
        try original.replace(at: 0, with: c)
        XCTAssertNotEqual(original.storageIdentity, snapshot.storageIdentity)
        XCTAssertEqual(original.lines, [c, b])
        XCTAssertEqual(snapshot.lines, [a, b])
    }

    func testRemoveSeparatesSharedStorage() {
        let original = ReceiptBuffer([a, b])
        var copy = original
        XCTAssertEqual(copy.removeLast(), b)
        XCTAssertNotEqual(original.storageIdentity, copy.storageIdentity)
        XCTAssertEqual(original.lines, [a, b])
        XCTAssertEqual(copy.lines, [a])
    }

    func testUniqueMutationDoesNotReplaceOuterStorage() throws {
        var buffer = ReceiptBuffer([a])
        let identity = buffer.storageIdentity
        buffer.append(b)
        XCTAssertEqual(buffer.storageIdentity, identity)
        try buffer.replace(at: 0, with: c)
        XCTAssertEqual(buffer.storageIdentity, identity)
        XCTAssertEqual(buffer.removeLast(), b)
        XCTAssertEqual(buffer.storageIdentity, identity)
        XCTAssertEqual(buffer.lines, [c])
        XCTAssertEqual(buffer.count, 1)
    }

    func testFailedOrEmptyMutationDoesNotDetachStorage() throws {
        let original = ReceiptBuffer([a])
        var copy = original
        for index in [-1, 1, Int.max] {
            XCTAssertThrowsError(try copy.replace(at: index, with: b)) { error in
                XCTAssertEqual(error as? ReceiptBufferError, .indexOutOfBounds)
            }
            XCTAssertEqual(original.storageIdentity, copy.storageIdentity)
            XCTAssertEqual(copy.lines, [a])
        }
        let empty = ReceiptBuffer()
        var emptyCopy = empty
        XCTAssertNil(emptyCopy.removeLast())
        XCTAssertEqual(emptyCopy.storageIdentity, empty.storageIdentity)
        XCTAssertEqual(emptyCopy.count, 0)
    }

    func testExportedArrayAndElementAreIndependentValues() {
        let buffer = ReceiptBuffer([a, b])
        var exported = buffer.lines
        exported[0].minor = 99
        exported.removeLast()
        XCTAssertEqual(buffer.lines, [a, b])
        XCTAssertEqual(exported, [ReceiptLine(id: "a", minor: 99)])
    }

    func testMultipleSnapshotsDetachOneWriterAtATime() throws {
        var original = ReceiptBuffer([a])
        var first = original
        let second = original
        XCTAssertEqual(first.storageIdentity, second.storageIdentity)
        first.append(b)
        XCTAssertEqual(original.storageIdentity, second.storageIdentity)
        XCTAssertNotEqual(first.storageIdentity, second.storageIdentity)
        try original.replace(at: 0, with: c)
        XCTAssertNotEqual(original.storageIdentity, second.storageIdentity)
        XCTAssertNotEqual(first.storageIdentity, original.storageIdentity)
        XCTAssertEqual(first.lines, [a, b])
        XCTAssertEqual(second.lines, [a])
        XCTAssertEqual(original.lines, [c])
    }

    func testRemoveAtDetachesOnlyTheMutatedSnapshot() throws {
        var edited = ReceiptBuffer([a, b, c])
        let snapshot = edited
        let removed = try edited.remove(at: 1)
        XCTAssertEqual(removed, b)
        XCTAssertEqual(edited.lines, [a, c])
        XCTAssertEqual(snapshot.lines, [a, b, c])
        XCTAssertNotEqual(edited.storageIdentity, snapshot.storageIdentity)
    }

    func testInvalidRemoveAtDoesNotDetachOrMutate() {
        let original = ReceiptBuffer([a, b])
        var copy = original
        for index in [-1, 2, Int.max] {
            XCTAssertThrowsError(try copy.remove(at: index)) { error in
                XCTAssertEqual(error as? ReceiptBufferError, .indexOutOfBounds)
            }
            XCTAssertEqual(copy.storageIdentity, original.storageIdentity)
            XCTAssertEqual(copy.lines, [a, b])
        }
    }

    func testRemoveAtOnUniqueStorageKeepsStorageIdentity() throws {
        var buffer = ReceiptBuffer([a, b, c])
        let identity = buffer.storageIdentity
        XCTAssertEqual(try buffer.remove(at: 0), a)
        XCTAssertEqual(buffer.storageIdentity, identity)
        XCTAssertEqual(buffer.lines, [b, c])
    }
}


extension ReceiptBufferTests {
    func testBatchValidatesEveryIndexBeforeDetachingOrWriting() throws {
        let original = ReceiptBuffer([a, b])
        var draft = original
        XCTAssertThrowsError(try draft.replace([(index: 0, line: c), (index: 2, line: c)])) { error in
            XCTAssertEqual(error as? ReceiptBufferError, .indexOutOfBounds)
        }
        XCTAssertEqual(draft.storageIdentity, original.storageIdentity)
        XCTAssertEqual(draft.lines, [a, b])

        XCTAssertThrowsError(try draft.replace([(index: 0, line: c), (index: 0, line: b)])) { error in
            XCTAssertEqual(error as? ReceiptBufferError, .duplicateIndex)
        }
        XCTAssertEqual(draft.storageIdentity, original.storageIdentity)
        XCTAssertEqual(draft.lines, [a, b])
    }

    func testBatchReplacementDetachesOnceAndPreservesSnapshot() throws {
        let original = ReceiptBuffer([a, b])
        var draft = original
        try draft.replace([(index: 0, line: c), (index: 1, line: a)])
        XCTAssertNotEqual(draft.storageIdentity, original.storageIdentity)
        XCTAssertEqual(original.lines, [a, b])
        XCTAssertEqual(draft.lines, [c, a])
    }

    func testEmptyBatchIsNoOpWithoutDetaching() throws {
        let original = ReceiptBuffer([a])
        var draft = original
        try draft.replace([])
        XCTAssertEqual(draft.storageIdentity, original.storageIdentity)
        XCTAssertEqual(draft.lines, [a])
    }
}
