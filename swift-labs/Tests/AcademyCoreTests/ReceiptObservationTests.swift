import XCTest
@testable import AcademyCore

final class ReceiptObservationTests: XCTestCase {
    func testStartIsIdempotentAndReceivesEvents() {
        let source = ReceiptEventSource()
        let observer = ReceiptObserver(source: source)
        defer { observer.stop() }
        source.emit(1)
        observer.start()
        observer.start()
        XCTAssertEqual(source.observerCount, 1)
        source.emit(2)
        source.emit(3)
        XCTAssertEqual(observer.received, [2, 3])
    }

    func testStopIsIdempotentAndPreventsNewDelivery() {
        let source = ReceiptEventSource()
        let observer = ReceiptObserver(source: source)
        defer { observer.stop() }
        observer.start()
        source.emit(1)
        observer.stop()
        observer.stop()
        XCTAssertEqual(source.observerCount, 0)
        source.emit(2)
        XCTAssertEqual(observer.received, [1])
    }

    func testLiveSubscriptionDoesNotKeepReleasedOwnerAlive() {
        let source = ReceiptEventSource()
        var observer: ReceiptObserver? = ReceiptObserver(source: source)
        weak var probe = observer
        observer?.start()
        observer = nil
        XCTAssertNil(probe)
        XCTAssertEqual(source.observerCount, 0)
        // Clean up the intentionally failing starter's cycle after observing it.
        probe?.stop()
    }

    func testCapturedDeliveryDoesNotKeepReleasedOwnerAlive() {
        let source = ReceiptEventSource()
        var observer: ReceiptObserver? = ReceiptObserver(source: source)
        weak var probe = observer
        observer?.start()
        let pending = source.captureDelivery(1)
        observer?.stop()
        observer = nil
        XCTAssertNil(probe)
        XCTAssertEqual(source.observerCount, 0)
        pending() // The already-captured callback must be safe after dismissal.
    }

    func testCapturedDeliveryAfterStopIsIgnoredWhileOwnerStillAlive() {
        let source = ReceiptEventSource()
        let observer = ReceiptObserver(source: source)
        defer { observer.stop() }
        observer.start()
        let pending = source.captureDelivery(1)
        observer.stop()
        pending()
        XCTAssertEqual(observer.received, [])
    }

    func testCapturedDeliveryFromOldSubscriptionIsIgnoredAfterRestart() {
        let source = ReceiptEventSource()
        let observer = ReceiptObserver(source: source)
        defer { observer.stop() }
        observer.start()
        let old = source.captureDelivery(1)
        observer.stop()
        observer.start()
        source.emit(2)
        old()
        XCTAssertEqual(source.observerCount, 1)
        XCTAssertEqual(observer.received, [2])
    }

    func testStoppingOneObserverDoesNotRemoveAnother() {
        let source = ReceiptEventSource()
        let first = ReceiptObserver(source: source)
        let second = ReceiptObserver(source: source)
        defer { first.stop(); second.stop() }
        first.start()
        second.start()
        source.emit(1)
        let pending = source.captureDelivery(2)
        first.stop()
        pending()
        source.emit(3)
        XCTAssertEqual(first.received, [1])
        XCTAssertEqual(second.received, [1, 2, 3])
        XCTAssertEqual(source.observerCount, 1)
    }
}
