// Subject-specific comparison prompts, not model answers or automatic grading.
export const interviewLenses={
  senior:'Explain the mechanism, cite a Swift or Xcode experiment, and name the failure you would test.',
  architect:'State the invariant, compare alternatives at the boundary, and defend the rejected option.',
  lead:'Explain the decision, ownership, rollout or rollback criteria, and the evidence you would ask the team to produce.',
  all:'Explain the mechanism, an example, a tradeoff, and what evidence would distinguish a correct answer.'
};
export const interviewGuides={
  values:['Separate language value semantics from storage sharing and reference identity.','Give a mutation example and explain what a test can and cannot establish about implementation costs.'],
  arc:['Name the object lifetime and ownership path rather than inferring a leak from allocation alone.','Describe a repeatable dismissal/cancellation experiment and how you would interpret a weak reference and memory graph.'],
  state:['Describe the identity boundary and owner of mutable state in a concrete list or navigation example.','Distinguish recomputation from identity changes; state how you would investigate frame timing without guessing.'],
  actors:['Explain the invariant that must survive suspension, and distinguish isolation from business correctness.','Describe explicitly controlled completion orders and the assertion that would catch a stale decision.'],
  http:['Separate cancellation, transport failure, HTTP status and decoding; identify the authority for an ambiguous result.','Defend a retry/key policy and an experiment that tests concurrent refresh or duplicate prevention.'],
  outbox:['Draw the durable intent and acknowledgement boundaries around a crash and replay.','State operation identity, reconciliation authority and the test needed for a conflicting payload or lost acknowledgement.'],
  boundaries:['Describe who owns state, composes dependencies and translates failures at a boundary.','Compare the alternatives under a specific change request; name an injected fixture and a migration risk.'],
  security:['Identify the exposed asset, trust boundary and immediate containment action without assuming local presence authorizes a server action.','Describe what evidence would confirm revocation/recovery and name a remaining threat without exposing real credentials.'],
  testing:['Name the invariant, failure injection point and assertion that distinguishes correct code from a mutation.','Explain why the chosen test layer is appropriate and what device or integration behavior remains untested.'],
  performance:['State the target scenario, device/build configuration and reproducible measurement plan.','Explain the baseline, repeated workload and tradeoff you would examine before claiming an improvement.'],
  lead:['Connect server authority, durable operation identity and recovery to a concrete failure sequence.','Defend an alternative, security boundary, rollout/rollback condition and the evidence a peer reviewer would need.']
};
