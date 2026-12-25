// Search metadata for the conceptual models actually mounted by the iOS subject.
// Shared replay models are explicitly named as such, not sold as actor/HTTP simulators.
export const iosLabs = [
  {lesson:'values', title:'Copy-on-write · Values → Practice', aliases:'copy on write swift array value semantics which swift array changes'},
  {lesson:'arc', title:'ARC · Ownership model', aliases:'automatic reference counting closure weak strong capture memory'},
  {lesson:'state', title:'SwiftUI identity · Receipt row state', aliases:'swiftui state identity reorder list row index stable identifier draft insert'},
  {lesson:'values', title:'Ledger replay and conflict', aliases:'money transaction idempotency safe integer'},
  {lesson:'actors', title:'Actor reentrancy · Suspension schedule', aliases:'actor isolation reentrancy await suspension scheduling interleaving stale check balance invariant'},
  {lesson:'http', title:'Replay model · HTTP lesson', aliases:'network retry replay conflict'},
  {lesson:'outbox', title:'Replay model · Offline outbox', aliases:'offline persistence idempotency retry'},
  {lesson:'testing', title:'Replay model · Testing lesson', aliases:'deterministic tests replay conflict'},
  {lesson:'performance', title:'Frame budget model', aliases:'refresh rate fps 60 120 display hitch performance'}
];
