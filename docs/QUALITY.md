# Release rubric (20 points)
Score each dimension 0 absent/incorrect, 1 partial, 2 complete and demonstrated. Critical inaccuracies or unsafe claims block release irrespective of total. Require >=16 and independent technical review before marking a lesson release-ready. Distinguish author self-review from learner evidence.

1. Objectives and prerequisite traceability
2. Definitions and first-principles accuracy
3. Mechanisms and diagrams
4. Worked examples and correct API/version guidance
5. Guided and independent coding with separate hints
6. Debugging, failures and edge cases
7. Performance, security and trade-offs
8. Transfer to production and interview defense
9. Assessment validity and deterministic evidence
10. Primary sources and accessibility/usability verification

## Initial author self-review, provisional
All 11 lessons contain the intended sections. The following conservative scores are author estimates, not independent certifications. Evidence gaps cap scores. A critical issue discovered later overrides the score.

| Lesson | Dimensions 1–10 | Total | Evidence gap |
|---|---|---:|---|
| Values | 2 2 2 1 2 2 2 2 1 1 | 17 | Currency scale policy exercise and browser check |
| ARC | 2 2 2 1 2 2 2 2 1 1 | 17 | Native memory graph exercise |
| SwiftUI state | 2 2 2 1 1 2 2 2 1 1 | 16 | Xcode identity/reorder tests |
| Actors | 2 2 2 1 2 2 2 2 1 1 | 17 | Deterministic reentrancy test beyond conceptual simulation |
| HTTP | 2 2 2 1 2 2 2 2 1 1 | 17 | URLProtocol integration, retry-after handling |
| Outbox | 2 2 2 1 1 2 2 2 1 1 | 16 | Durable persistence/crash tests |
| Boundaries | 2 2 2 1 1 2 2 2 1 1 | 16 | Executable adapter exercise |
| Security | 2 2 2 1 1 2 2 2 1 1 | 16 | Device lock and Keychain tests |
| Testing | 2 2 2 1 2 2 2 2 1 1 | 17 | More independent challenge and test mutation |
| Performance | 2 2 2 1 1 2 2 2 1 1 | 16 | Native device traces |
| Architecture defense | 2 2 2 1 1 2 2 2 1 1 | 16 | Actual peer defense and rubric validation |

None are certified release-ready. Planned topics are unscored and not presented as finished lessons. Source retrieval for learnsystem.design was blocked and Apple docs rendered JavaScript-only in web fetch; Swift Evolution proposals SE-0306 and SE-0461 were reachable. Further source and API review needed. Browser execution was blocked by environment policy; no accessibility conformance claim.

## Improvement process
Track unaided first attempt, delayed recall on novel items, independently passing tests, incident diagnosis and rubric-scored architecture defense. Do not substitute lesson count, repeated quiz completion, simulated benchmarks or synthetic learner data. Prioritize defects and evidence gaps. For each cycle: establish baseline; form hypothesis; change one bounded item; run appropriate tests; compare results; review sources; record limitations; publish via review branch only after gates pass. Roll back regressions. No actual learner data collected yet.

## Supplemental engineering independence rubric (10 points)
For substantially revised problem-first lessons, score 0 absent, 1 partial, 2 demonstrated for each: problem framing and falsifiable hypothesis; independent investigation with primary sources; controlled experiment and reproducible result; alternative reasoning/trade-offs and escalation; transfer under a changed constraint. Target >=8/10 for a fully revised lesson, independently reviewed; this supplements but never replaces the 20-point technical gate. Author design review is not a learner score. Preserve wrong attempts and reflections honestly; a simulated result is not native execution, and local drafts are not assessed evidence. High Agency (https://www.highagency.com/) is teaching inspiration, not validated outcome evidence.
