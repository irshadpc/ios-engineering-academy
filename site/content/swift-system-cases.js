// Illustrative traces with synthetic inputs. No account data or network calls.
export const systemCases = {
  struct: [
    'A receipt editor and its preview disagree about the merchant name.',
    'Give both views the same observable editor instance when edits should appear immediately.',
    'Type Tea while Save is pending. Both views can show Tea before the server accepts it. Sharing identity alone does not notify a view.',
    'Reject Save in a fake store. Restore the last accepted name in both views or keep the draft visibly unsaved. Use an independent draft if Cancel must discard edits.'
  ],
  value: [
    'A reviewer edits a note and the signed receipt changes too.',
    'Capture the note text as a String in the signed snapshot. Keep the editable note in the draft.',
    'Copy a receipt containing a Note object and change its text from A to B. Both copies still point to that object, so the signed view can show B during review.',
    'Pause submission, change the draft, then read the snapshot. Require A in the snapshot and B in the draft. Repeat with a second nested reference.'
  ],
  cow: [
    'A statement export starts just before another payment arrives.',
    'Pass a snapshot of the payment IDs to the exporter. Append new IDs only to the live array.',
    'The exporter keeps [7, 8] while the feed becomes [7, 8, 9]. Shared storage can make the initial copy cheap. Mutating shared storage may require copying elements.',
    'Hold the export open, append 9 and assert both arrays. Profile the first append with a large snapshot alive. Repeat with mutable class elements to expose shared inner state.'
  ],
  optional: [
    'A balance tile flashes ₹0 before the first response.',
    'Represent an unknown amount with nil. Use optional binding to format a returned amount and a separate state for loading or failure.',
    'An outstanding request has no amount yet. Replacing nil with zero makes a pending balance look like an empty account.',
    'Delay the fake response, then send zero. Assert Loading first and ₹0 only after success. Reject the next request and check that an error replaces the spinner.'
  ],
  protocol: [
    'A test store needs to exercise the same loading screen as the production store.',
    'Declare load as a store protocol requirement. Put reusable formatting in an extension.',
    'The screen calls load through the contract. A controlled fake can hold the response so the test can inspect the loading state.',
    'Inject the fake, assert one load, then release a failure. Require a retry action. Run the same contract checks against a fixture-backed adapter.'
  ],
  dispatch: [
    'A receipt says “Standard” even though the business formatter says “Business”.',
    'Make label() a protocol requirement if each conformer must supply its own behavior. An extension can still provide a default.',
    'With an extension-only label, a concrete call can return Business while the same instance viewed through the protocol returns Standard. No data changed between renders.',
    'Print both calls before and after declaring the requirement. For a struct that implements label(), expect Business on both paths after the change. Audit other conformers before rollout.'
  ],
  generic: [
    'The first pending transfer should open a transfer detail screen.',
    'Use first<T>(_ items: [T]) -> T? to keep the element type through the selection helper.',
    'While the list is empty, the result is nil. When a transfer arrives the caller gets a typed transfer without a runtime cast. The helper does not wait for data.',
    'Run with an empty transfer array and then one item. Repeat with a receipt array. Check the inferred types at compile time and the selected IDs at runtime.'
  ],
  associated: [
    'A batch import mixes receipt rows with refund rows.',
    'Give Importer an associated Record type. A generic pipeline can pass I.Record from its decoder to the matching writer.',
    'The compiler rejects incompatible record types before an import starts. During the import, a malformed receipt can still fail decoding.',
    'Try connecting a refund writer to a receipt importer in a scratch target. Then use a matching writer and feed one malformed row. Check the diagnostic separately from the row error.'
  ],
  closure: [
    'A delayed confirmation shows the amount of a later edit.',
    'Capture the submitted amount by value when creating the confirmation closure. Read current state separately if the UI needs it.',
    'Submit 100, edit the variable to 150, then invoke the closure. A shared variable reads 150. A capture list [amount] preserves the original integer 100.',
    'Store both callbacks and invoke them after the edit. Assert 150 and 100 respectively. Repeat with a mutable class to see why capturing a reference does not freeze its properties.'
  ],
  escape: [
    'A failed upload keeps a completion handler for Retry.',
    'Mark the stored callback @escaping and define who clears it on success, cancellation and permanent failure.',
    'The upload method returns while the handler is still retained. Each object it captures strongly can remain alive throughout a long retry delay.',
    'Use a fake retry queue. Cancel before releasing the response, then drain the queue. Assert the stored handler was cleared and no stale success reached the screen.'
  ],
  arc: [
    'Every visit to the receipt screen leaves another controller alive.',
    'Draw the ownership loop from controller to loader to callback and back. Capture the controller weakly when delivery is optional.',
    'Pop the screen while a download is pending. A strong loop keeps it alive even after navigation releases it. A weak capture lets it deallocate if no other owner remains.',
    'Keep a weak probe, dismiss the screen and hold the fake download open. Check the probe becomes nil before completion. Repeat ten times and inspect remaining owners if it does not.'
  ],
  weak: [
    'A delivery callback fires after the user closes the receipt screen.',
    'Use a weak screen reference for optional UI updates. Reserve unowned for a lifetime guaranteed to outlast every access.',
    'After deallocation the weak reference reads nil, so the UI update can be skipped. Accessing a dangling unowned reference would trap.',
    'Release the screen before invoking the fake callback. Assert no render and one persisted receipt. Keep mandatory saving in a longer-lived service.'
  ],
  errors: [
    'Retry keeps fetching a receipt that the parser cannot decode.',
    'Catch decoding and transport failures separately. Preserve the cause so the screen can offer the right recovery.',
    'A temporary connection failure may justify a bounded retry of a read. The same malformed bytes still fail while repeated requests keep the spinner running.',
    'Feed invalid JSON and assert one fetch with a format error. Then simulate a timeout followed by valid data. Check the retry limit and stop loading on either terminal result.'
  ],
  di: [
    'A receipt lookup fails only on a slow connection.',
    'Inject the transport and clock into the lookup service so a test controls both completion and timeout.',
    'Hold the response and advance the fake clock to the deadline. The screen should leave Loading even if the original request finishes later.',
    'Release a late success after timeout and verify the chosen terminal state stays stable. Reverse the order and require success. Report the event order and request ID if either fails.'
  ],
  access: [
    'Two screens can overwrite a balance while a transfer is pending.',
    'Expose public private(set) var balance and route changes through a validated operation on the owning model.',
    'Other types cannot assign the property directly. Two allowed operations can still interleave across a suspension, so access control alone cannot protect the balance.',
    'Try an external assignment in a scratch client and inspect the compiler error. Then issue two valid operations against a fake store and verify the final balance under both completion orders.'
  ],
  objc: [
    'An existing Objective-C checkout screen needs progress from a Swift uploader.',
    'Expose a small NSObject adapter with an @objc method and representable parameters. Keep Swift-only generic types inside the adapter.',
    'The caller can receive progress while the upload runs. The bridge itself does not choose a callback queue or cancel delivery when the screen closes.',
    'Build an Objective-C test client against the generated Swift header. Deliver 50 percent, dismiss, then finish. Check UI delivery on the main thread and no update to the dismissed screen.'
  ],
  await: [
    'A customer switches accounts during a balance refresh.',
    'Record the account and request ID before awaiting the fetch. Check both again before presenting the result.',
    'A cache hit might return without suspending. A network wait can let the user switch from A to B before A returns. The old result still belongs to A.',
    'Test an immediate hit and a paused fetch. Switch to B before releasing A. Assert B never displays A’s amount. Repeat A → B → A with distinct request IDs.'
  ],
  task: [
    'A receipt refresh survives navigation and updates a screen that has reopened.',
    'Keep the refresh task handle with the screen model. Cancel it when the refresh is superseded and guard publication with the current request ID.',
    'Dropping the handle leaves the task free to finish. Even after cancellation a transport may deliver a result, so an old task could clear the new spinner.',
    'Start A, start B and finish A first. Require B to stay loading until B finishes. Keep durable payment submission separate from a screen-owned refresh.'
  ],
  group: [
    'Three bank summaries jump between rows as responses arrive.',
    'Return the original row index with each child result and place results into indexed slots in the parent.',
    'Launch A, B and C. If C completes first, appending to a list puts C in row one. Indexed slots let row three fill while A and B remain pending.',
    'Use controlled completions C → B → A, consuming each before releasing the next. Assert the first visible slot is empty after C and the final order is A, B, C. Decide how one failed row should appear.'
  ],
  actor: [
    'Two receipt uploads finish together and the progress count advances only once.',
    'Keep the count in an actor and increment it inside one isolated method without suspension.',
    'Separate reads can both see 4 before either writes 5. With one isolated increment per completion the two operations move the count from 4 to 6.',
    'Force both reads before either write in the broken version. Then await two isolated increments and assert 6. Add a duplicate completion and decide whether IDs must also be deduplicated.'
  ],
  main: [
    'The loading indicator freezes while a statement is decoded.',
    'Publish screen state on @MainActor. Move expensive parsing to a separate worker actor and return a transferable summary.',
    'Synchronous decoding on the main actor delays other UI work. Wrapping that code in a Task that inherits the same isolation can still block interaction.',
    'Use the same large fixture in both versions. Compare main-thread work in Instruments while scrolling. Check identical totals and test dismissal before publication.'
  ],
  sendable: [
    'Two import workers edit the same transaction object.',
    'Pass an immutable Sendable snapshot between workers or keep mutation behind an actor.',
    'An unchecked conformance leaves synchronization to the author. Concurrent writes to an unprotected shared object can race while the import runs.',
    'Enable strict checking in a scratch target and remove the unchecked promise. Inspect the diagnostic at the transfer boundary. Use snapshots, join the workers and verify the original input stayed unchanged.'
  ],
  cancel: [
    'A cancelled statement export keeps using CPU.',
    'Check cancellation between chunks with try Task.checkCancellation() and clean up partial output on exit.',
    'Calling cancel() sets a flag. Work inside the current chunk can continue until a check observes it. Larger chunks can delay the stop.',
    'Pause at the first chunk boundary, cancel, then release. Assert no second chunk starts and no partial file is published. Compare smaller chunks against the extra checking cost.'
  ],
  reentry: [
    'Two purchases compete for a balance of ₹100.',
    'Treat authorization as a suspension boundary. Recheck funds in the same isolated step as the local debit. Let the server enforce the actual funds constraint.',
    'A checks ₹80 and waits. B spends ₹40, leaving ₹60. A resumes with an obsolete check. Applying ₹80 now would leave −₹20.',
    'Pause A, finish B and resume A. Require ₹60 and no local A debit. If A already obtained an external hold, reconcile or release it using its operation ID before retrying.'
  ],
  continuation: [
    'A legacy balance lookup delivers a timeout and then a late success.',
    'Use one synchronized completion path to take and clear the checked continuation before resuming it. Route cancellation through the same path.',
    'If timeout wins, the waiting task receives that error. The success callback must find no continuation left. A second resume can trap and a missing resume can strand the caller.',
    'Drive both callback orders with a fake and count one terminal result per run. Test cancellation before registration too. Record early cancellation so registration can finish immediately.'
  ],
  swift6: [
    'A shared cache builds in one target but stops a migration in another.',
    'Check each target’s Swift language mode and concurrency settings. Move shared writes into an isolated cache API.',
    'A build diagnostic appears before execution. During a running refresh the underlying risk is overlapping unsynchronized writes. Changing compiler mode cannot repair the cache logic.',
    'Build the same fixture in Swift 5 mode with complete checks and Swift 6 mode. Compare diagnostics, then verify two concurrent inserts survive. Roll back the mode separately if needed while retaining the isolation fix.'
  ]
};
