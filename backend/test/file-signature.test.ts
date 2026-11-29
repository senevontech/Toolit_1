import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { contentMatchesExtension } from '../src/common/file-signature';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sig-test-'));

function file(name: string, bytes: Buffer | string) {
  const p = path.join(dir, name);
  fs.writeFileSync(p, bytes);
  return p;
}

test('accepts real files', () => {
  assert.ok(contentMatchesExtension(file('a.pdf', '%PDF-1.7\n...'), '.pdf'));
  assert.ok(contentMatchesExtension(file('a.docx', Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2])), '.docx'));
  assert.ok(contentMatchesExtension(file('a.doc', Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0])), '.doc'));
  assert.ok(contentMatchesExtension(file('a.mp4', Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypisom')])), '.mp4'));
  assert.ok(contentMatchesExtension(file('a.webm', Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0])), '.webm'));
  assert.ok(contentMatchesExtension(file('a.mp3', Buffer.from('ID3\x04\x00')), '.mp3'));
  assert.ok(contentMatchesExtension(file('b.mp3', Buffer.from([0xff, 0xfb, 0x90, 0x00])), '.mp3'));
  assert.ok(contentMatchesExtension(file('a.wav', Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt ')])), '.wav'));
  assert.ok(contentMatchesExtension(file('a.m4a', Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypM4A ')])), '.m4a'));
  assert.ok(contentMatchesExtension(file('a.txt', 'hello world'), '.txt'));
});

test('rejects renamed / disguised files', () => {
  assert.ok(!contentMatchesExtension(file('fake.pdf', 'not a pdf'), '.pdf'));
  assert.ok(!contentMatchesExtension(file('exe.pdf', Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00])), '.pdf'));
  assert.ok(!contentMatchesExtension(file('pdf.docx', '%PDF-1.4'), '.docx'));
  assert.ok(!contentMatchesExtension(file('text.mp4', 'just text'), '.mp4'));
  assert.ok(!contentMatchesExtension(file('bin.txt', Buffer.from([0x00, 0x01, 0x02])), '.txt'));
});

test('rejects unknown extensions and missing files', () => {
  assert.ok(!contentMatchesExtension(file('a.exe', 'MZ'), '.exe'));
  assert.ok(!contentMatchesExtension(path.join(dir, 'missing.pdf'), '.pdf'));
});
