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
    private struct Row {
        var payment: Payment
    }

    func testAppendThenEditOrReplaceNestedPayment() {
        for replace in [false, true] {
            let signed = [Row(payment: Payment(cents: 1250))]
            var draft = signed
            draft.append(Row(payment: Payment(cents: 500)))
            XCTAssertEqual(signed.count, 1)
            XCTAssertTrue(signed[0].payment === draft[0].payment)

            if replace {
                draft[0].payment = Payment(cents: 1300)
            } else {
                draft[0].payment.cents = 1300
            }

            XCTAssertEqual(signed[0].payment === draft[0].payment, !replace)
            XCTAssertEqual(signed.map { $0.payment.cents }, [replace ? 1250 : 1300])
            XCTAssertEqual(draft.map { $0.payment.cents }, [1300, 500])
        }
    }

    private final class Payee {
        var name: String
        init(_ name: String) { self.name = name }
    }

    private final class RefundPayment {
        let cents: Int
        let payee: Payee
        init(_ cents: Int, _ payee: Payee) {
            self.cents = cents
            self.payee = payee
        }
    }

    func testRefundPaymentReplacementCanStillSharePayee() {
        for separate in [false, true] {
            let signed = RefundPayment(1250, Payee("Mira"))
            let recipient = separate ? Payee(signed.payee.name) : signed.payee
            let draft = RefundPayment(1300, recipient)
            XCTAssertFalse(signed === draft)
            XCTAssertEqual(signed.payee.name, draft.payee.name)
            XCTAssertEqual(signed.payee === draft.payee, !separate)

            draft.payee.name = "Noor"
            XCTAssertEqual(signed.cents, 1250)
            XCTAssertEqual(draft.cents, 1300)
            XCTAssertEqual(signed.payee.name, separate ? "Mira" : "Noor")
            XCTAssertEqual(draft.payee.name, "Noor")
        }
    }
}
