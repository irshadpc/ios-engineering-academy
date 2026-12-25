# Swift exercise · URLSession transport boundary

Implement the transport port from the balance boundary exercise using an injected URLSession. The test suite runs Foundation's actual URLSession with a private custom URLProtocol that intercepts every request; no live service, credentials, DNS or timing sleeps. Swift package tests run on Linux CI with FoundationNetworking; the async URLSession API requires iOS 15/macOS 12 or later on Apple platforms. Apple-device networking remains unverified.

## Attempt
1. Run `swift test --filter SessionBalanceTransportTests` in `swift-labs`. Finish the previous BalanceBoundary exercise as well, because one test composes the adapter.
2. In `Sources/AcademyCore/SessionBalanceTransport.swift`, validate the configured HTTPS endpoint, reject user info, fragments and duplicate accountID query items. Reject blank account IDs. Preserve existing query items and encode a single accountID with URLComponents.
3. Construct GET with Accept application/json; await the injected session. Require HTTPURLResponse; return status and raw data without interpreting HTTP status or decoding. Keep cancellation and transport errors separate from HTTP responses. No retry in this layer.
4. Run the four tests. The fixture rejects wrong method, URL, query or Accept header. It returns success or forbidden bytes and synthetic URLError timeout/cancelled errors. Cancellation is a fixture error, not proof of cancellation of an in-flight request.
5. Independently add a test for a non-HTTP response and, on Apple platforms, a controlled in-flight task cancellation experiment. Use an explicit gate rather than a timed sleep. Only after your attempt compare the separate solution and run `python3 tests/check_reference.py` from the repository root.

## Production limits
This is a synthetic read-only endpoint contract, not payment transport. No authentication or redirect policy is implemented; in a production client, enforce trusted origins and redirect rules, protect account identifiers in URLs/logs, and coordinate credentials, privacy, retry policy and response size limits. The server must authorize each account. URLComponents query encoding must match the server's actual query contract, especially literal plus signs; this fixture tests the Foundation query round trip only.

Primary references: [URLSession.data(for:delegate:)](https://developer.apple.com/documentation/foundation/urlsession/data(for:delegate:)), [URLSessionConfiguration.protocolClasses](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/protocolclasses).
