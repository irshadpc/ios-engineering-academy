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
    precondition(export() == 100, "The captured value must not follow the first edit")

    draft.amount = 200
    precondition(export() == 100, "The captured value must remain the creation-time snapshot")
    precondition(draft.amount == 200, "The source object should still reflect its latest edit")

    print("Snapshot fixed at creation: export 100; draft after edits 200")
}

verifyExport()
