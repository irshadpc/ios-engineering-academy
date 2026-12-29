import XCTest

// One waiter. Opening before the child starts is also valid.
private actor RaceGate {
    private var opened = false
    private var waiter: CheckedContinuation<Void, Never>?

    func wait() async {
        if opened { return }
        await withCheckedContinuation { waiter = $0 }
    }

    func open() {
        opened = true
        waiter?.resume()
        waiter = nil
    }
}

private actor RaceLog {
    private(set) var events: [String] = []
    func record(_ event: String) { events.append(event) }
}

private func race(first: String, cooperate: Bool) async -> [String] {
    let log = RaceLog()
    let gate = RaceGate()
    let selected = await withTaskGroup(of: String.self) { group in
        for source in ["A", "B"] {
            group.addTask {
                if source == first { return source }
                await gate.wait()
                let cancelled = Task.isCancelled
                await log.record(cancelled ? "cancelled" : "active")
                if !cooperate || !cancelled { await log.record("decode") }
                await log.record("exit " + source)
                return source
            }
        }
        let reply = await group.next() ?? "missing"
        await log.record("select " + reply)
        group.cancelAll()
        await gate.open()
        return reply  // The scope still waits for the sibling.
    }
    await log.record("display " + selected)
    return await log.events
}

@MainActor
final class GroupRaceTests: XCTestCase {
    func testCheckedSiblingSkipsDecode() async {
        let events = await race(first: "B", cooperate: true)
        XCTAssertEqual(events, ["select B", "cancelled", "exit A", "display B"])
    }

    func testIgnoringCancellationDelaysDisplayWithoutReplacingWinner() async {
        let events = await race(first: "A", cooperate: false)
        XCTAssertEqual(events, ["select A", "cancelled", "decode", "exit B", "display A"])
    }
}
