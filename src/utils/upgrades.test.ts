import assert from 'node:assert/strict';
import test from 'node:test';
import { validateAppsScriptWebAppUrl } from './appsScriptValidation';
import { buildPdfFromJpegPages } from './pdfExporter';
import { findAccountByIdentifier, normalizeUsername, type StoredAuthAccount } from '../../server/auth';

test('validateAppsScriptWebAppUrl accepts official Google Apps Script Web App URLs only', () => {
  const valid = validateAppsScriptWebAppUrl(
    'https://script.google.com/macros/s/AKfycbz1234567890ABCDEFGHIJKLMN_opqr/exec'
  );
  assert.equal(valid.ok, true);
  assert.equal(
    valid.normalizedUrl,
    'https://script.google.com/macros/s/AKfycbz1234567890ABCDEFGHIJKLMN_opqr/exec'
  );

  // Reject SSRF attempts (HTTP, localhost, internal IPs, foreign hosts, wrong path)
  assert.equal(validateAppsScriptWebAppUrl('http://script.google.com/macros/s/AKfycbz1234567890ABCDEFGHIJKLMN/exec').ok, false);
  assert.equal(validateAppsScriptWebAppUrl('https://127.0.0.1/macros/s/AKfycbz1234567890ABCDEFGHIJKLMN/exec').ok, false);
  assert.equal(validateAppsScriptWebAppUrl('https://evil.example.com/macros/s/AKfycbz1234567890ABCDEFGHIJKLMN/exec').ok, false);
  assert.equal(validateAppsScriptWebAppUrl('https://script.google.com/macros/s/short/dev').ok, false);
});

test('Admin ID (username) normalization and identifier lookup work for both ID and Email', () => {
  assert.equal(normalizeUsername('  Admin_Bukhur 01! '), 'admin_bukhur01');

  const accounts: StoredAuthAccount[] = [
    {
      id: 'usr-1',
      username: 'direktur_bm',
      name: 'Direktur',
      email: 'direktur@bukhurmalang.com',
      role: 'super_admin',
      status: 'active',
      passwordHash: 'hash',
      passwordSalt: 'salt',
      createdAt: '2026-12-15T00:00:00Z',
      lastActive: '2026-12-15',
    },
  ];

  assert.equal(findAccountByIdentifier(accounts, 'DIREKTUR_BM')?.id, 'usr-1');
  assert.equal(findAccountByIdentifier(accounts, 'direktur@bukhurmalang.com')?.id, 'usr-1');
  assert.equal(findAccountByIdentifier(accounts, 'unknown_id'), undefined);
});

test('buildPdfFromJpegPages constructs a valid multi-page PDF 1.4 binary with DCTDecode streams', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdf = buildPdfFromJpegPages([
    { bytes: fakeJpeg, width: 1240, height: 1754 },
    { bytes: fakeJpeg, width: 1240, height: 1754 },
  ]);

  const text = new TextDecoder('latin1').decode(pdf);
  assert.ok(text.startsWith('%PDF-1.4\n'), 'PDF should start with %PDF-1.4 header');
  assert.ok(text.includes('/Count 2'), 'PDF should list 2 pages');
  assert.ok(text.includes('/Filter /DCTDecode'), 'PDF should embed JPEG streams via DCTDecode');
  assert.ok(text.includes('xref\n'), 'PDF should contain xref table');
  assert.ok(text.endsWith('%%EOF'), 'PDF should end with %%EOF');
});
