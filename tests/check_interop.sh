#!/usr/bin/env bash
set -euo pipefail
lab="$(cd "$(dirname "$0")/../swift-labs/Interop" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"
xcrun swiftc -parse-as-library -module-name ReceiptKit -emit-object "$lab/Receipt.swift" \
    -emit-objc-header-path ReceiptKit-Swift.h -o Receipt.o
grep 'labelForPercent:' ReceiptKit-Swift.h
xcrun clang -fobjc-arc -fmodules -I. -c "$lab/Client.m" -o Client.o
xcrun swiftc Client.o Receipt.o -framework Foundation -o client
./client
echo 'Objective-C client passed'
if xcrun clang -fobjc-arc -fmodules -I. -DOLD_SELECTOR -fsyntax-only "$lab/Client.m" >selector.log 2>&1; then
    echo 'Old selector unexpectedly compiled' >&2
    exit 1
fi
grep -E 'error:.*progress:' selector.log
if xcrun swiftc -typecheck -D STRUCT_INPUT "$lab/Receipt.swift" >bridge.log 2>&1; then
    echo 'Swift struct unexpectedly exported' >&2
    exit 1
fi
grep -E 'error:.*cannot be represented in Objective-C' bridge.log
