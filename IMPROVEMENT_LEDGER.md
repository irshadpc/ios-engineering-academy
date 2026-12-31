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

## 2026-12-31 — V4-160 (ARC unowned lifetime lab)
- Added a conceptual unowned-capture path that distinguishes a temporary strong lifetime extension from a retain cycle, safe weak late delivery, and an unsafe unowned lifetime assumption.
- Added wrong-path feedback, explicit lifetime prediction, and transfer to delegate invalidation and deterministic native ownership evidence.

## 2026-12-31 — V4-165 (native copy-on-write indexed removal)
- Added a bounds-checked `ReceiptBuffer.remove(at:)` exercise that validates before copy-on-write detachment, returns the removed value, and preserves shared snapshots.
- Added deterministic tests for invalid indices, shared-storage detachment, and unique-storage identity preservation.


## 2026-12-31 — V4-166 (V4-129 delivered)
- Learner-facing native copy-on-write exercise: ReceiptBuffer.replace(_) validates every index and rejects duplicate indices before detaching or mutating; empty batches are no-ops. Invalid batches preserve values and storage identity; valid batches detach once while preserving snapshots.
- Deterministic tests cover invalid later indices, duplicate indices, valid snapshot-preserving replacement, and empty no-op. Full GitHub Actions run 52957811452 passed: npm, Swift starter/reference suite, browser smoke/regression matrices, and macOS interoperability.
- Published merge: 0f9388b199266ae520f7a5647e7d072ee44d2a96 (PR #95). Vercel production deployment for this exact SHA is READY (dpl_Gf2VRQxuAH4ucEg8B8Lzk8MLveWX). No learner outcome claims; independent learner evidence remains absent.


## 2026-12-31 — V4-170 (V4-127 delivered)
- Learner-facing protocol-dispatch break test now distinguishes a missing required witness (invalid conformance) from a valid dispatch outcome, with explicit wrong-prediction feedback, a compiler-authority boundary, and transfer documentation.
- Full GitHub Actions run 52991637524 passed: npm, Swift starter/reference suite, browser smoke/regression matrices, and macOS interoperability.
- Published merge: 0b8fbda61b419a93a990566e2b76229d1025bd1d (PR #94). No learner outcome claims; independent learner evidence remains absent.

## 2026-12-31 — V4-171 (V4-124 delivered)
- Learner-facing closure/escaping-closure exercise now rejects unsupported callback modes and non-boolean cancellation inputs with a clear RangeError; valid live, snapshot, inline, cancellation, and one-shot semantics remain unchanged.
- Full GitHub Actions run 53000131399 passed: npm, Swift starter/reference suite, browser smoke/regression matrices, and macOS interoperability.
- Published merge: 4ce5d0abfac1ffa3ed6fab20e6f222b374d18c30 (PR #92). No learner outcome claims; independent learner evidence remains absent.

## 2026-12-31 — V4-172 (V4-123 delivered)
- Learner-facing associated-type revision now requires a pre-hint prediction for valid and mismatched pairings, directs learners to compiler-backed tests, distinguishes compile-time rejection from runtime behavior, and adds a changed-constraint transfer.
- Full GitHub Actions run 53009189251 passed: npm, Swift starter/reference suite, browser smoke/regression matrices, and macOS interoperability.
- Published merge: 57ab7f1176515a65dd1dbd0ca8ccff4ff3c21665 (PR #91). No learner outcome claims; independent learner evidence remains absent.

## 2027-01-01 — V4-173 (error-handling prediction-first delivered)
- Deepened the existing Error handling P1 topic with a problem-first prediction, deterministic typed-error experiment, try?/do-catch comparison, unknown-error propagation, and retry-policy transfer.
- Full GitHub Actions run 53018172140 passed: npm, Swift starter/reference suite, browser smoke/regression matrices, and macOS interoperability.
- Published merge: 07239b72cbff76768d61267d13ecb5faa8eea3e9 (PR #104). No learner outcome claims; independent learner evidence remains absent.
