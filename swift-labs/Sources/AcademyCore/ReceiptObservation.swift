import Foundation

/// A serial, synchronous fixture. It models already-captured callback delivery, not threads.
/// Use from one isolation domain; no Sendable or production event-system contract is implied.
public final class ReceiptEventSource {
    private var handlers: [UUID: (Int) -> Void] = [:]

    public init() {}
    public var observerCount: Int { handlers.count }

    fileprivate func subscribe(id: UUID, handler: @escaping (Int) -> Void) {
        handlers[id] = handler
    }

    fileprivate func unsubscribe(id: UUID) { handlers.removeValue(forKey: id) }

    // A test seam for events captured before stop but delivered afterward.
    // The returned closure retains the captured handlers independently of the source.
    func captureDelivery(_ receipt: Int) -> () -> Void {
        let captured = Array(handlers.values)
        return { for handler in captured { handler(receipt) } }
    }

    public func emit(_ receipt: Int) { captureDelivery(receipt)() }
}

/// A screen-like observer of synthetic receipt IDs. Owns its source and subscription lifetime.
public final class ReceiptObserver {
    private let source: ReceiptEventSource
    private var activeID: UUID?
    public private(set) var received: [Int] = []

    public init(source: ReceiptEventSource) { self.source = source }

    public func start() {
        guard activeID == nil else { return }
        let id = UUID()
        activeID = id
        source.subscribe(id: id) { receipt in
            // TODO: the stored callback must not own the observer. Also reject delivery
            // captured under a subscription that has stopped or been replaced.
            self.received.append(receipt)
        }
    }

    public func stop() {
        guard let id = activeID else { return }
        activeID = nil
        source.unsubscribe(id: id)
    }

    deinit { stop() }
}
