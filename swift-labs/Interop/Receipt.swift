import Foundation

public struct Reading {
    let percent: Int
}

@objc(ACAReceipt)
public final class Receipt: NSObject {
    #if STRUCT_INPUT
    @objc(labelForPercent:)
    public static func label(_ value: Reading) -> String {
        format(value)
    }
    #else
    @objc(labelForPercent:)
    public static func label(_ percent: Int) -> String {
        format(Reading(percent: percent))
    }
    #endif

    private static func format(_ value: Reading) -> String {
        guard (0...100).contains(value.percent) else { return "Invalid" }
        return "\(value.percent)%"
    }
}
