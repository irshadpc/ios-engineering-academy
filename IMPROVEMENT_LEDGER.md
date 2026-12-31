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

## 2026-12-11 — sprint 003 (review branch)
- Proxy evidence: original content test checks prerequisite existence but not cycles or duplicate edges. Current 11-lesson graph is acyclic; preventive validation, not a discovered live cycle. Hypothesis: DFS active/done sets reject impossible prerequisite paths before publication. Added subject-neutral validator, two test groups covering five invalid graphs and a valid shared-dependency graph, and included all test files in npm test. No version-sensitive Swift claim or lesson text changed; existing provisional rubric scores unchanged, no independent certification. Node 22.16.0: 9/9 passed on reconstructed review-branch engine/test/content with matching baseline blob hashes. Native/browser not rerun. No learner data. Review branch only; remote CI pending. Cumulative accepted local: 3; attempted: 3; merged: 0. Next: executable ownership/concurrency labs and test evidence documentation.

## Post-sprint UX redesign — 2026-12-11
- This review increment is outside the concluded 100-iteration sprint; no retroactive increase to the original 3/100 result. Proxy evidence: pilot presented an expanded mobile navigation and a continuous long lesson, with no resume, playground directory or interview directory. Implemented an original Swift-accented responsive shell, mobile curriculum collapse, four lesson segments, previous/next navigation, last-lesson resume, theme preference, playground and interview directories, preserving original curriculum and storage keys. Reference inspiration: https://learnsystem.design/ (indexed content, not direct visual inspection). No Swift lesson text or provisional rubric scores changed.
- Actual Chromium inline DOM regression: 320/390/768/1440px passed layout, navigation/search, role, sections, replay, quiz, evidence fixture, resume, playground, interview, theme and incidents. Found/fixed mobile collapse and long-text overflow. HTTP navigation is blocked by environment policy; tests load exact local CSS/app with fetch/storage fixtures, not real origin persistence or network/module loading. Existing HTTP browser test updated for section navigation but not rerun successfully. Actual Node 22.16.0: all 9 test groups passed on reconstructed review-branch baseline with matching engine, curriculum, package and tests. Syntax checks passed. No native Xcode, full accessibility, real learner outcomes, or Vercel preview certification. Existing shared replay model remains; topic-specific labs and richer visualizations still needed. Review branch only.

## 2026-12-30 — V4-133 (review branch)
- Scheduled occurrence: 08:00 IST. Main baseline: `158c21144c9b1eb8ff3ac32863ab79531ecf99ae`.
- Learner-visible native lab improvement: the Sendable snapshot fixture now performs two controlled edits (₹100 → ₹150 → ₹200) after closure creation and asserts that the `@Sendable` snapshot continues to return ₹100 while the mutable source object reaches ₹200. This makes capture timing and value-vs-reference behavior observable beyond a single edit.
- Local Swift 6.2.1 Linux `bash tests/check_sendable.sh`: both Swift 5 and Swift 6 snapshot builds executed and printed the expected trace; the deliberately invalid reference fixture emitted the expected Swift 5 warning and Swift 6 error. This is a negative-control pass, not a claim that the invalid fixture runs.
- Not run: full `npm test`, complete Swift package suite, browser matrix, independent lesson review, GitHub CI and Vercel exact-SHA deployment. The PR remains unmerged pending those gates. No learner outcome or performance claim.

## 2026-12-30 — V4-125 (review branch)
- Investigated the exact failing CI job from PR #92. npm and Swift steps passed; the investigation browser step failed because a broad status locator matched both the revision feedback and nested protocol-dispatch break-test live region.
- Changed only the test locator to select the first revision status, retaining the “Reconsider” assertion and both accessible live regions. No product behavior changed.
- Base main: 158c21144c9b1eb8ff3ac32863ab79531ecf99ae. Test source blob before edit: 3a3ee79245c3c07e28539592bde9883e226479bc. Full browser/npm/Swift rerun and deployment are pending CI; no release certification or learner outcome claim.

## 2026-12-30 — V4-134 (review branch)
- Scheduled occurrence: 09:00 IST. Base: PR #93 head `da7c67db32fe5551355c1e6a28715c730c59a2cc` (which already contains V4-125's wrong-answer locator correction).
- Evidence: PR #93's CI run 52596579665 passed npm, Swift and the broad browser suite, then failed at the *correct-answer* assertion because the same broad `.revision [role=status]` selector still matched both the revision status and nested dispatch-break live region.
- Changed only that second assertion to select the first revision status, preserving the exact "Correct" assertion and both accessible live regions. No runtime or learner-facing behavior was altered.
- Full validation is delegated to the repository's unchanged GitHub Actions gates after PR creation; no local browser execution is claimed. Keep the candidate unmerged until npm, Swift, browser, macOS interoperability, independent review and deployment gates are satisfied.

## 2026-12-30 — V4-137 (review branch)
- Main baseline: `1e2a57297883cf462990b8a201902006d35406ed`. Inspected open PRs #91–#102; this increment is isolated from the existing retry, stale-search, copy-on-write and protocol work.
- Learner-visible native Swift improvement: `ApprovalBudget.approve` now rechecks cancellation and available budget after its async validator resumes, before committing the debit in the same actor turn. This addresses actor reentrancy: actor isolation does not preserve a pre-await invariant.
- Added deterministic XCTest coverage for competing approvals with controlled completion order, cancellation after suspended validation, and validation rejection.
- Swift 6.2.1 Linux minimal reconstructed package: 3 tests passed, 0 failures. Full repository suite, browser matrix, independent review, CI and Vercel exact-SHA deployment remain unverified. No learner outcome or production deployment claimed.

## CI regression repair — PR #103
- Reproduced the failing GitHub Actions step from run 52694867216: a broad `.revision [role=status]` locator matched both the protocol-dispatch feedback and an independent empty live region.
- Narrowed the assertion to the status element containing the expected `Reconsider` feedback. This preserves the two live regions and tests the intended learner feedback rather than hiding or deleting accessible output.
- Python syntax validation performed locally; full investigation browser suite and all CI gates must pass on the updated PR before merge. This repair is not counted as a separate scheduled V4 delivery until the authenticated scheduler occurrence and successful publication gates are established.

## 2026-12-30 — V4-136 (review branch)
- Main baseline: `1e2a57297883cf462990b8a201902006d35406ed`. Open PRs #91–#101 were inspected; this increment does not overlap the associated-type, protocol dispatch, COW, Sendable or stale-search changes.
- Implemented the previously unfilled `RetryingBalanceTransport` lab: at most one retry for `URLError.timedOut` only; exact account ID is preserved; HTTP responses and non-timeout errors pass through; cancellation is checked before/after transport and after the injected wait; wait errors stop before a second request.
- Added a problem-first V4 lesson with prediction, deterministic trace cases, independent transfer and explicit non-retry safety boundary. The exercise does not recommend retrying payment writes or layered retry clients.
- Swift 6.2.1 Linux: minimal package harness using the exact changed source and existing test file passed all 9 `RetryingBalanceTransportTests` (0 failures), including pre-cancel, cancellation during first/second transport, cancellation during wait, 429/503, non-timeout errors, wait failure and timeout exhaustion.
- Not run: full repository Swift suite, npm suite, browser viewport/theme/focus/deep-link matrix, native Xcode, independent 20-point/10-point review, GitHub CI or Vercel exact-SHA READY verification. No learner outcomes or production latency claims. Review branch only; do not mark release-ready.

## 2026-12-30 — V4-135 (review branch)
- Scheduled occurrence: 10:00 IST. Main baseline: `d62d9370ffa84da00c8a3ba6482173e61e414c07`.
- Added one learner-facing incident to `site/content/ios.json`: an older asynchronous search response overwrites a newer query. Learners choose a deterministic completion-order experiment, distinguish response correctness from freshness, then transfer the fix to repeated identical query text with distinct request identities.
- Includes wrong-path feedback, explicit evidence prompts (expected/observed, assumptions, request identity and completion order), a commit-boundary freshness rule, cancellation caveat, senior trade-off defense and a minimal-reproduction escalation step. No measured learning claim.
- Content parsed as JSON after the write; fetched branch content contains the unique incident and four total incidents. Automated Node/browser/Swift suites and independent technical review have not run. CI and preview verification remain pending; not release-ready and not merged.

## V4-158 CI repair — stale-search incident count
- Updated the existing incident-studio assertions from three to four scenarios after adding the deterministic stale-search case.
- Kept the stable existing case links and browser navigation checks unchanged.

## 2026-12-30 — V4-132 (reconciled learner lab)
- Added an explicitly conceptual value trace to the Sendable capture exercise, separating compiler diagnostic prediction from the post-edit reference/scalar value.
- Regression coverage verifies mutable-reference capture observes ₹150, scalar snapshot capture remains ₹100, and unsupported selections are rejected.
- This remains a simulation and does not claim native execution or learner outcome evidence.

