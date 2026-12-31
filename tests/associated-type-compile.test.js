import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const fixture = new URL('../swift-labs/Tests/AcademyCoreTests/RecordImportTests.swift', import.meta.url);
readFileSync(fixture, 'utf8');

const swift = spawnSync('swiftc', ['--version'], {encoding: 'utf8'});
const compilerAvailable = !swift.error && swift.status === 0;

test('associated-type equality accepts matching records and rejects a mismatched writer', {skip: !compilerAvailable && 'Swift compiler is unavailable'}, () => {
  const valid = spawnSync('swiftc', ['-typecheck', fixture.pathname], {encoding: 'utf8'});
  assert.equal(valid.status, 0, valid.stderr || valid.stdout);

  const invalid = spawnSync('swiftc', ['-typecheck', '-D', 'MISMATCH', fixture.pathname], {encoding: 'utf8'});
  assert.notEqual(invalid.status, 0, 'ReceiptDecoder must not write into Inbox<Refund>');
  assert.match(invalid.stderr, /requires the types ['"]?Receipt['"]? and ['"]?Refund['"]? be equivalent/);
});
