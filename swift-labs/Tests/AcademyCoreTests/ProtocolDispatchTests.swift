import XCTest

private protocol ExtensionFormat {}
private extension ExtensionFormat {
    func label() -> String { "Standard" }
}

private protocol RequiredFormat {
    func label() -> String
}
private extension RequiredFormat {
    func label() -> String { "Standard" }
}

private struct Preview: ExtensionFormat {
    func label() -> String { "Business" }
}
private struct Invoice: RequiredFormat {
    func label() -> String { "Business" }
}
private struct BasicPreview: ExtensionFormat {}
private struct BasicInvoice: RequiredFormat {}

private func export<T: ExtensionFormat>(_ x: T) -> String { x.label() }
private func export<T: RequiredFormat>(_ x: T) -> String { x.label() }

final class ProtocolDispatchTests: XCTestCase {
    func testExtensionOnly() {
        let x = Preview()
        XCTAssertEqual(x.label(), "Business")
        XCTAssertEqual(export(x), "Standard")
        XCTAssertEqual((x as any ExtensionFormat).label(), "Standard")
    }

    func testRequirement() {
        let x = Invoice()
        XCTAssertEqual(x.label(), "Business")
        XCTAssertEqual(export(x), "Business")
        XCTAssertEqual((x as any RequiredFormat).label(), "Business")
    }

    func testDefaultsWithoutCustomMethods() {
        let a = BasicPreview()
        let b = BasicInvoice()
        XCTAssertEqual([a.label(), export(a), (a as any ExtensionFormat).label()],
                       ["Standard", "Standard", "Standard"])
        XCTAssertEqual([b.label(), export(b), (b as any RequiredFormat).label()],
                       ["Standard", "Standard", "Standard"])
    }
}
