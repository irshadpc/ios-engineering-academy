# iOS Engineering Academy — pilot 0.1

A separate subject pack and reusable static learning engine, using the requested Universal Engineering Academy design principles. Existing AI academy source was inspected but no shared standalone framework was identified in its root; the engine here is a new, compatible conceptual implementation, not a fork or claimed drop-in replacement. Inspired by interactive systems learning, with original content and design. The reference site could not be opened during research.

## Run

```sh
python3 -m http.server 8000 --directory site
# visit http://localhost:8000
npm test
cd swift-labs && swift test
```

The starter compiles but intentionally fails challenge assertions; work through TODOs before consulting `solutions/AcademyCore.swift`. The solution file is outside the site and is not automatically shown by the app. To validate reference code without changing the starter, run `python3 tests/check_reference.py` from the root. Four reference XCTest methods exercise ledger replay/conflict, overflow, outbox ordering/acknowledgement and HTTP status policy. All simulated data are synthetic.

## Vercel / GitHub

Create a separate GitHub repository `irshadpc/ios-engineering-academy`. Push this root. Import into Vercel with Root Directory `site`, Framework `Other`, no build/install command, output directory `.`. Preview before promotion. The site is static; no backend or API keys required. Do not publish the Swift solutions under the site root.

## Scope

9 modules, 11 pilot lessons, 3 role paths, diagnostic quiz, spaced review, local evidence records, 4 project milestones, 3 incident exercises, conceptual replay/frame models. Native build, UI testing, accessibility audit, all remaining planned lessons and independent 20-point review are outstanding. The same replay model is reused in three lessons; specialize labs in later cycles. The pilot quizzes are formative, not proof of job readiness. There is no Swift compiler in the browser, account sync, automated grading of evidence, or central analytics. Local progress is stored in the browser and can be cleared.

`site/platform/` is subject-agnostic presentation and assessment logic; `site/content/ios.json` is the subject data (the app still assumes an iOS filename and includes pilot domain models). `swift-labs/` contains portable practice; `solutions/` is separate. `docs/QUALITY.md` specifies review gates. `docs/NATIVE.md` and `docs/CAPSTONE.md` describe manual extensions. See `docs/TEST_RESULTS.md` for actual verification.
