// Short reading aids derived from the authored lessons and their primary references.
// The full lesson carries the mechanism, counterexamples and source links.
export const iosTerms = [
  {term:'Value semantics',aliases:'value copy independent mutation',lesson:'values',definition:'Mutating one value does not change an independent copy. This describes behavior, not a fixed memory location.'},
  {term:'Copy-on-write',aliases:'cow copy on write shared storage',lesson:'values',section:'practice',definition:'A value can share backing storage until mutation requires independent storage; copying a value need not immediately copy its storage.'},
  {term:'Automatic Reference Counting (ARC)',aliases:'arc ownership object lifetime',lesson:'arc',definition:'Swift manages class-instance lifetime through reference counting. Strong references keep instances alive; ownership cycles can prevent deallocation.'},
  {term:'Weak reference',aliases:'weak capture non owning',lesson:'arc',definition:'A non-owning reference that becomes nil when its referenced instance is deallocated.'},
  {term:'Unowned reference',aliases:'unowned capture non owning',lesson:'arc',definition:'A non-owning reference used when the referenced instance is expected to remain alive at access. Access after deallocation is invalid for ordinary unowned references.'},
  {term:'View identity',aliases:'swiftui identity stable identifier',lesson:'state',definition:'The identity SwiftUI uses to associate persistent state with a view across description updates.'},
  {term:'Actor reentrancy',aliases:'await suspension interleaving actor isolation',lesson:'actors',definition:'An actor-isolated operation can suspend at an await, allowing other work on the actor before it resumes. State assumptions may need revalidation.'},
  {term:'Idempotency',aliases:'retry same intended effect',lesson:'http',definition:'Repeating an operation has the same intended effect as performing it once; responses may differ.'},
  {term:'Transactional outbox',aliases:'durable persisted intent atomic outbox',lesson:'outbox',definition:'Persist an intended operation atomically with the local state change that creates it. Sending and acknowledging it are separate steps.'},
  {term:'Dependency injection',aliases:'di collaborators composition root',lesson:'boundaries',definition:'Supply dependencies from outside a consumer rather than constructing concrete collaborators inside it.'},
  {term:'Threat model',aliases:'security assets trust boundary',lesson:'security',definition:'A description of protected assets, adversaries, trust boundaries and mitigations.'},
  {term:'Failure injection',aliases:'deterministic fake controlled fault',lesson:'testing',definition:'Introduce a controlled fault so a test can verify recovery or whether an invariant still holds.'},
  {term:'Frame hitch',aliases:'hitch delayed frame scrolling',lesson:'performance',definition:'A missed or delayed frame. Synthetic nominal-interval arithmetic alone cannot establish that a device experienced a hitch.'},
  {term:'Invariant',aliases:'state transitions property',lesson:'lead',definition:'A property that must remain true across valid state transitions.'}
];
