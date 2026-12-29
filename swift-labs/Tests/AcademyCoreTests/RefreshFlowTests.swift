import XCTest

// Each fake has one reader. A test chooses the response order, without sleeps.
private actor ControlledRead {
    private var reader: CheckedContinuation<Int, Never>?
    private var start: CheckedContinuation<Void, Never>?
    private var end: CheckedContinuation<Void, Never>?
    private var finished = false
    private(set) var sawCancellation = false

    private(set) var entered = false

    func read() async -> Int {
        entered = true
        let value: Int = await withCheckedContinuation {
            reader = $0
            start?.resume()
            start = nil
        }
        sawCancellation = Task.isCancelled
        finished = true
        end?.resume()
        end = nil
        return value
    }

    func waitForStart() async {
        if reader == nil { await withCheckedContinuation { start = $0 } }
    }

    func reply(_ value: Int) async {
        reader?.resume(returning: value)
        reader = nil
        if !finished { await withCheckedContinuation { end = $0 } }
    }
}

@MainActor
private final class SummaryScreen {
    var selected = "A"
    var summary: [Int]?

    func refresh(_ balance: ControlledRead, _ receipts: ControlledRead) async {
        let original = selected
        async let amount = balance.read()
        async let count = receipts.read()
        let pair = await (amount, count)
        guard !Task.isCancelled, selected == original else { return }
        summary = [pair.0, pair.1]
    }
}

@MainActor
final class RefreshFlowTests: XCTestCase {
    private func exercise(switchAccount: Bool = false, dismiss: Bool = false, balanceFirst: Bool = false) async {
        let screen = SummaryScreen()
        let balance = ControlledRead(), receipts = ControlledRead()
        let handle = Task { await screen.refresh(balance, receipts) }
        await balance.waitForStart()
        await receipts.waitForStart()
        let enteredBeforeRelease = await receipts.entered
        XCTAssertTrue(enteredBeforeRelease, "Both children entered before either reply")
        if balanceFirst { await balance.reply(80) } else { await receipts.reply(3) }
        XCTAssertNil(screen.summary)
        if switchAccount { screen.selected = "B" }
        if dismiss { handle.cancel() }
        if balanceFirst { await receipts.reply(3) } else { await balance.reply(80) }
        await handle.value
        let cancelled = await balance.sawCancellation
        XCTAssertEqual(cancelled, dismiss && !balanceFirst)
        XCTAssertEqual(screen.summary, switchAccount || dismiss ? nil : [80, 3])
    }

    func testConsecutiveAwaitsDelayReceiptStart() async {
        let balance = ControlledRead(), receipts = ControlledRead()
        let handle = Task {
            let amount = await balance.read()
            let count = await receipts.read()
            return [amount, count]
        }
        await balance.waitForStart()
        let enteredBeforeRelease = await receipts.entered
        XCTAssertFalse(enteredBeforeRelease, "Receipt call passed the pending balance await")
        await balance.reply(80)
        await receipts.waitForStart()
        await receipts.reply(3)
        let summary = await handle.value
        XCTAssertEqual(summary, [80, 3])
    }

    func testBothOrders() async {
        await exercise()
        await exercise(balanceFirst: true)
    }
    func testSwitchDuringSuspension() async { await exercise(switchAccount: true) }
    func testCancellationReachesPendingChild() async { await exercise(dismiss: true) }
}
