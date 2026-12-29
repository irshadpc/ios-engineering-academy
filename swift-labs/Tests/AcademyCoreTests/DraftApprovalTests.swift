import XCTest

private actor ReviewDraft {
    private var payee = "Mira"
    private var revision = 1
    private(set) var approvedRevision: Int?

    func edit(_ name: String) {
        payee = name
        revision += 1
        approvedRevision = nil
    }

    func review(compareRevision: Bool, validate: @Sendable () async -> Bool) async {
        let sent = (payee, revision)
        guard await validate() else { return }
        // Name-only mode is the deliberately broken control.
        if compareRevision ? revision == sent.1 : payee == sent.0 {
            approvedRevision = revision
        }
    }
}

@MainActor
final class DraftApprovalTests: XCTestCase {
    func testUndoReproducesStaleNameMatch() async {
        for safe in [false, true] {
            let draft = ReviewDraft()
            await draft.review(compareRevision: safe) {
                await draft.edit("Noor")
                await draft.edit("Mira")
                return true
            }
            let result = await draft.approvedRevision
            XCTAssertEqual(result, safe ? nil : 3)
        }
    }

    func testFreshApprovalIsInvalidatedByEdit() async {
        let draft = ReviewDraft()
        await draft.review(compareRevision: true) { true }
        let before = await draft.approvedRevision
        XCTAssertEqual(before, 1)
        await draft.edit("Noor")
        let after = await draft.approvedRevision
        XCTAssertNil(after)
    }

    func testOldReplyDoesNotEraseNewerApproval() async {
        let draft = ReviewDraft()
        await draft.review(compareRevision: true) {
            await draft.edit("Noor")
            await draft.review(compareRevision: true) { true }
            return true
        }
        let result = await draft.approvedRevision
        XCTAssertEqual(result, 2)
    }
}
