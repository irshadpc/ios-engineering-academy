#!/usr/bin/env bash
set -euo pipefail
source_file="$(cd "$(dirname "$0")/.." && pwd)/swift-labs/SendableLab/ReceiptCapture.swift"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
for mode in 5 6; do
    swiftc -swift-version "$mode" -strict-concurrency=complete -warnings-as-errors "$source_file" -o "$work/export"
    "$work/export"
done

# Only type-check the invalid variant. Never execute the shared capture.
check_reference() {
    swiftc -swift-version "$1" -strict-concurrency=complete -D REFERENCE -typecheck "$source_file"
}
check_reference 5 >"$work/legacy" 2>&1 || { cat "$work/legacy"; exit 1; }
cat "$work/legacy"
grep -Eq "warning:.*capture of 'draft'.*non-[Ss]endable type.*Draft" "$work/legacy"
if check_reference 6 >"$work/strict" 2>&1; then
    echo "Unexpected Swift 6 acceptance of the mutable reference" >&2
    exit 1
fi
cat "$work/strict"
grep -Eq "error:.*capture of 'draft'.*non-[Ss]endable type.*Draft" "$work/strict"
