public struct Wallet {
    public private(set) var balance = 100
    var pending = 0

    public init() {}

    public mutating func debit(_ amount: Int) -> Bool {
        guard amount > 0, amount <= balance else { return false }
        balance -= amount
        return true
    }
}
