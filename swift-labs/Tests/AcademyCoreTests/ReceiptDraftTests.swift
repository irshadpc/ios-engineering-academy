import XCTest
@testable import AcademyCore

final class ReceiptDraftTests: XCTestCase {
    private let a = DraftReceipt(id: "A", title: "Coffee")
    private let b = DraftReceipt(id: "B", title: "Train")
    private let c = DraftReceipt(id: "C", title: "Books")

    private func fixture() -> ReceiptDrafts {
        var store = ReceiptDrafts()
        XCTAssertTrue(store.replaceReceipts([a, b]))
        XCTAssertTrue(store.edit("keep receipt", for: "B"))
        return store
    }

    func testReorderPreservesDraftOnSameReceipt() {
        var store = fixture()
        XCTAssertTrue(store.replaceReceipts([b, a]))
        XCTAssertEqual(store.receipts.map(\.id), ["B", "A"])
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertNil(store.draft(for: "A"))
    }

    func testInsertionAndMetadataRefreshPreserveIdentity() {
        var store = fixture()
        let renamed = DraftReceipt(id: "B", title: "Rail travel")
        XCTAssertTrue(store.replaceReceipts([c, a, renamed]))
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertNil(store.draft(for: "A"))
        XCTAssertNil(store.draft(for: "C"))
        XCTAssertEqual(store.visibleReceipts(matching: "RAIL"), [renamed])
    }

    func testFilteringDoesNotRemoveHiddenDraftAndEditUsesIdentity() {
        var store = fixture()
        XCTAssertEqual(store.visibleReceipts(matching: "coffee"), [a])
        XCTAssertEqual(store.visibleReceipts(matching: "missing"), [])
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertTrue(store.edit("coffee note", for: "A"))
        XCTAssertEqual(store.visibleReceipts(matching: ""), [a, b])
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertEqual(store.draft(for: "A"), "coffee note")
    }

    func testRemovalPrunesOnlyRemovedDraftAndRejectsStaleEditor() {
        var store = fixture()
        XCTAssertTrue(store.edit("coffee note", for: "A"))
        XCTAssertTrue(store.replaceReceipts([b, c]))
        XCTAssertFalse(store.edit("late edit", for: "A"))
        XCTAssertNil(store.draft(for: "A"))
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertNil(store.draft(for: "C"))
    }

    func testRemovedThenReintroducedReceiptStartsWithoutDraft() {
        var store = fixture()
        XCTAssertTrue(store.replaceReceipts([a, c]))
        XCTAssertTrue(store.replaceReceipts([a, b]))
        XCTAssertNil(store.draft(for: "B"))
    }

    func testDuplicateSnapshotIsRejectedAtomically() {
        var store = fixture()
        XCTAssertFalse(store.replaceReceipts([b, DraftReceipt(id: "B", title: "Duplicate")]))
        XCTAssertEqual(store.receipts, [a, b])
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertNil(store.draft(for: "A"))
    }

    func testEmptySnapshotAndValueCopyAreIndependent() {
        var store = fixture()
        var copy = store
        XCTAssertTrue(copy.edit("new draft", for: "B"))
        XCTAssertEqual(store.draft(for: "B"), "keep receipt")
        XCTAssertTrue(store.replaceReceipts([]))
        XCTAssertFalse(store.edit("late edit", for: "B"))
        XCTAssertNil(store.draft(for: "B"))
        XCTAssertEqual(copy.draft(for: "B"), "new draft")
    }
}
