final class Draft {
    var amount = 100
}

func makeExport(_ draft: Draft) -> @Sendable () -> Int {
    #if REFERENCE
    return { [draft] in draft.amount }
    #else
    return { [amount = draft.amount] in amount }
    #endif
}

func verifyExport() {
    let draft = Draft()
    let export = makeExport(draft)
    draft.amount = 150
    precondition(export() == 100)
    precondition(draft.amount == 150)
    print("Export 100, draft 150")
}

verifyExport()
