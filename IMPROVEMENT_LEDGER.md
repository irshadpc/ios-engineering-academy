# Baseline cycle 000
- 9 modules, 36 planned topics, 11 pilot lessons, 4 cumulative project briefs, 3 incident drills. Independent repository package prepared.
- Node: 3 test groups passed. Swift 6.2.1 Linux: starter compiles and intentionally fails 6 tests (18 assertions); reference: 6 tests pass. Browser test blocked by environment navigation policy, not passed. Native Xcode validation unavailable.
- Priority: browser and native verification; then expand Swift first-principles prerequisites, protocols/generics and independent exercises, followed by durable outbox tests.
- No observed learner outcomes, no measured performance benchmarks, no live deployment. Review quality rubric and unresolved source verification before release.

## 2026-12-11 — sprint 001–002 (review branch)
- 001: Proxy regression evidence: replay accepted an unsafe individual amount after a negative balance offset it. Hypothesis: validate each amount before arithmetic. Added safe-integer guard and tests for unsafe input and overflow. ECMAScript Number.isSafeInteger contract: https://tc39.es/ecma262/#sec-number.issafeinteger . No lesson text changed; existing provisional Values rubric 17/20 unchanged, not independently certified.
- 002: Proxy regression evidence: frame model accepted Infinity and numeric strings. Hypothesis: finite numeric inputs prevent misleading budget results. Added finite-number guard and regression cases. ECMAScript Number.isFinite contract: https://tc39.es/ecma262/#sec-number.isfinite . Existing provisional Performance rubric 16/20 unchanged; no lesson release certification.
- Actual local Node 22.16.0: baseline 5/5, new tests before fixes 5/7, after fixes 7/7. Baseline engine/test/content blob hashes matched main. No native or browser rerun; no real learner evidence. Review branch only, CI and preview pending at publication. IDs reserved here; subsequent batches must inspect open sprint branches/PRs as well as main before assigning IDs.
- Accepted local engineering improvements: 2; attempted: 2; merged: 0 at publication. Next: curriculum prerequisite graph integrity, executable Swift ownership labs, missing test-results documentation.
