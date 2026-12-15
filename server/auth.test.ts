import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  hashPassword,
  revokeSessionToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth.ts';
import { buildPublicSitePayload, PRIVATE_UPLOADS_DIR, resolveConfinedFile } from './storage.ts';
import { INITIAL_SITE_STATE } from '../src/data/seedData.ts';

describe('Backend Auth, Path Confinement & Private Agreement Isolation', () => {
  it('hashes and verifies passwords with scrypt timing-safe check', () => {
    const { hash, salt } = hashPassword('BukhurMalang#2026');
    assert.equal(verifyPassword('BukhurMalang#2026', hash, salt), true);
    assert.equal(verifyPassword('WrongPassword', hash, salt), false);
  });

  it('signs, verifies, and revokes Bearer session tokens', () => {
    const token = signSessionToken({
      sub: 'usr-1',
      email: 'super@bukhurmalang.com',
      name: 'Super Admin',
      role: 'super_admin',
    });
    const payload = verifySessionToken(token);
    assert.ok(payload);
    assert.equal(payload.role, 'super_admin');

    revokeSessionToken(token);
    assert.equal(verifySessionToken(token), null);
  });

  it('blocks path traversal attempts outside confined upload directories', () => {
    assert.equal(resolveConfinedFile(PRIVATE_UPLOADS_DIR, '../database.json'), null);
    assert.equal(resolveConfinedFile(PRIVATE_UPLOADS_DIR, '../../etc/passwd'), null);
    const valid = resolveConfinedFile(PRIVATE_UPLOADS_DIR, 'signed-doc-123.pdf');
    assert.ok(valid);
    assert.equal(valid.startsWith(path.resolve(PRIVATE_UPLOADS_DIR) + path.sep), true);
  });

  it('strips all private agreements, inquiries, users, and private docs from public site payload', () => {
    const publicPayload = buildPublicSitePayload(INITIAL_SITE_STATE) as unknown as Record<string, unknown>;
    assert.equal('agreements' in publicPayload, false);
    assert.equal('inquiries' in publicPayload, false);
    assert.equal('users' in publicPayload, false);
    assert.equal('activityLog' in publicPayload, false);
    const publicDocs = publicPayload.legalityDocuments as Array<{ visibility: string }>;
    assert.equal(publicDocs.some((d) => d.visibility === 'private_admin'), false);
  });
});
