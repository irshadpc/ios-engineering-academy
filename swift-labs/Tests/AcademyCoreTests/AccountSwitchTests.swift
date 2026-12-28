import XCTest

@MainActor
private final class BalanceTile {
    private var active = ""
    private var request = 0
    private(set) var amount: Int?

    func refresh(_ account: String, fetch: @MainActor () async -> Int?) async {
        request += 1
        let id = request
        active = account
        amount = nil
        let reply = await fetch()
        guard active == account, request == id else { return }
        amount = reply
    }
}

final class AccountSwitchTests: XCTestCase {
    // Inject the intervening actions inside the fetch. No timing or thread assumptions.
    @MainActor
    func testLateBalanceCannotCrossAccounts() async {
        let tile = BalanceTile()
        await tile.refresh("A") { 40 }
        await tile.refresh("A") {
            await tile.refresh("B") {
                XCTAssertNil(tile.amount)
                return 0
            }
            XCTAssertEqual(tile.amount, 0)
            return 80
        }
        XCTAssertEqual(tile.amount, 0)
    }

    @MainActor
    func testReturnVisitRejectsEarlierRequestForSameAccount() async {
        let tile = BalanceTile()
        await tile.refresh("A") {
            await tile.refresh("B") {
                await tile.refresh("A") { 25 }
                return nil
            }
            XCTAssertEqual(tile.amount, 25)
            return 80
        }
        XCTAssertEqual(tile.amount, 25)
    }
}
