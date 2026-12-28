#!/usr/bin/env bash
set -euo pipefail
lab="$(cd "$(dirname "$0")/../swift-labs/AccessLab" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"
swiftc -parse-as-library -emit-module -emit-object -module-name WalletKit "$lab/Wallet.swift" -o Wallet.o
swiftc -I . "$lab/Client.swift" Wallet.o -o client
./client
expect_rejection() {
    if swiftc -I . -typecheck -D "$1" "$lab/Client.swift" > diagnostic 2>&1; then
        echo "Unexpected success for $1" >&2
        exit 1
    fi
    cat diagnostic
    grep -E "error:.*$2" diagnostic
}
expect_rejection DIRECT_WRITE 'balance.*setter is inaccessible'
expect_rejection INTERNAL_READ 'pending.*internal'
