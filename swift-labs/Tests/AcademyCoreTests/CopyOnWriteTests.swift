import XCTest

final class CopyOnWriteTests: XCTestCase {
    private struct Receipt {
        var cents: Int
    }

    private final class Payment {
        var cents: Int

        init(cents: Int) {
            self.cents = cents
        }
    }

    func testMutatingValueElementAndAppendingDoNotChangeSnapshot() {
        var original = [Receipt(cents: 1250), Receipt(cents: 500)]
        let snapshot = original

        original[0].cents = 1300
        original.append(Receipt(cents: 250))

        XCTAssertEqual(original.map(\.cents), [1300, 500, 250])
        XCTAssertEqual(snapshot.map(\.cents), [1250, 500])
    }

    func testSharedReferenceMutationIsVisibleFromBothArrays() {
        let original = [Payment(cents: 1250)]
        let snapshot = original

        original[0].cents = 1300

        XCTAssertTrue(original[0] === snapshot[0])
        XCTAssertEqual(original[0].cents, 1300)
        XCTAssertEqual(snapshot[0].cents, 1300)
    }

    func testReplacingAndRemovingSlotsDoesNotAlterOtherArray() {
        var original = [Payment(cents: 1250), Payment(cents: 500)]
        let snapshot = original

        original[0] = Payment(cents: 1250)
        original.removeLast()

        XCTAssertFalse(original[0] === snapshot[0])
        XCTAssertEqual(original.map(\.cents), [1250])
        XCTAssertEqual(snapshot.map(\.cents), [1250, 500])
    }
}
