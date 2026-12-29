#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
bash "$root/tests/check_access.sh"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/Sources" "$work/Tests"
cp "$root/swift-labs/Package.swift" "$work/"
cp -R "$root/swift-labs/Sources/AcademyCore" "$work/Sources/"
cp -R "$root/swift-labs/Tests/AcademyCoreTests" "$work/Tests/"
bash "$root/tests/check_sendable.sh"
(cd "$work" && swift build && swift test list)
if (cd "$work" && swift test); then echo 'Unexpected: starter passed all tests'; exit 1; fi
cp "$root/solutions/AcademyCore.swift" "$work/Sources/AcademyCore/AcademyCore.swift"
cp "$root/solutions/PersistedOutbox.swift" "$work/Sources/AcademyCore/PersistedOutbox.swift"
cp "$root/solutions/BalanceBoundary.swift" "$work/Sources/AcademyCore/BalanceBoundary.swift"
cp "$root/solutions/SessionBalanceTransport.swift" "$work/Sources/AcademyCore/SessionBalanceTransport.swift"
cp "$root/solutions/ApprovalBudget.swift" "$work/Sources/AcademyCore/ApprovalBudget.swift"
cp "$root/solutions/ReceiptBuffer.swift" "$work/Sources/AcademyCore/ReceiptBuffer.swift"
cp "$root/solutions/ReceiptObservation.swift" "$work/Sources/AcademyCore/ReceiptObservation.swift"
cp "$root/solutions/ReceiptDrafts.swift" "$work/Sources/AcademyCore/ReceiptDrafts.swift"
cp "$root/solutions/RetryingBalanceTransport.swift" "$work/Sources/AcademyCore/RetryingBalanceTransport.swift"
cp "$root/solutions/ReceiptSearch.swift" "$work/Sources/AcademyCore/ReceiptSearch.swift"
cp "$root/solutions/SecureReceiptRefresh.swift" "$work/Sources/AcademyCore/SecureReceiptRefresh.swift"
cp "$root/solutions/FrameTrace.swift" "$work/Sources/AcademyCore/FrameTrace.swift"
(cd "$work" && swift test)

# Check the same fixture with and without its deliberately invalid pairing.
fixture="$work/Tests/AcademyCoreTests/RecordImportTests.swift"
swiftc -typecheck "$fixture"
if swiftc -typecheck -D MISMATCH "$fixture" >"$work/mismatch.log" 2>&1; then
    echo "Unexpected: refund writer accepted receipts"
    exit 1
fi
cat "$work/mismatch.log"
grep -E 'error:.*(Receipt.*Refund|Refund.*Receipt)' "$work/mismatch.log"
