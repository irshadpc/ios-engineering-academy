# Native client extension (specification, not implemented)
Create an iOS App target in Xcode using SwiftUI. Choose deployment target based on documented API availability; record SDK/toolchain versions. Add local AcademyCore package. Keep pure ledger domain separate from UI, database, network and Keychain adapters. Build a transaction list with stable operation IDs, loading/error/empty states and Dynamic Type. Introduce fake repository and fixture URLProtocol adapter. Test state restoration, VoiceOver, large text, airplane mode, concurrent requests, logout, expired credentials and device lock. Implement transactional durable outbox before claiming crash safety. Use Instruments on a device to compare identical workloads; save trace, device, OS, build configuration, sample count and uncertainty. No real money or production credentials. Acceptance: native build, deterministic unit tests, UI tests and evidence from supported devices; no claims until verified.

## Native receipt search challenge
[Investigate stale search results](RECEIPT_SEARCH.md) using actual Swift actors and deterministic XCTest gates. The separate reference stays outside the site.

## Native secure receipt refresh challenge
[Investigate local credential access versus server authorization](SECURE_RECEIPT.md) using injected Swift ports and deterministic XCTest. No device Keychain or service is accessed by these fixtures.

## Native variable-interval trace challenge
[Investigate synthetic per-sample work and intervals](FRAME_TRACE.md) using integer microseconds and deterministic XCTest. This is not a device trace or hitch measurement.
