import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AGREEMENT_STATUS_LABELS,
  buildInitialBlocksFromFields,
  canRolePerform,
  createEmptyAgreement,
  diffAgreementSections,
  filterAgreements,
  parseInlineFormatting,
} from './agreementUtils.ts';
import type { CommercialAgreement } from '../types/site.ts';

describe('Agreement Utilities & Security Formatting', () => {
  it('parses inline bold, italic, and underline safely without HTML injection', () => {
    const tokens = parseInlineFormatting('**Pihak Pertama** wajib __menjaga mutu__ dan *rahasia* <script>alert(1)</script>');
    assert.equal(tokens.some((t) => t.bold && t.text === 'Pihak Pertama'), true);
    assert.equal(tokens.some((t) => t.underline && t.text === 'menjaga mutu'), true);
    assert.equal(tokens.some((t) => t.italic && t.text === 'rahasia'), true);
    const scriptToken = tokens.find((t) => t.text.includes('<script>'));
    assert.ok(scriptToken);
    assert.equal(scriptToken.bold, undefined);
  });

  it('defines all 9 required agreement statuses in ID and AR', () => {
    const keys = Object.keys(AGREEMENT_STATUS_LABELS);
    assert.equal(keys.length, 9);
    for (const key of keys) {
      const label = AGREEMENT_STATUS_LABELS[key as keyof typeof AGREEMENT_STATUS_LABELS];
      assert.ok(label.id.length > 0);
      assert.ok(label.ar.length > 0);
    }
  });

  it('builds structured blocks from 28 fields without auto-translating Arabic legal clauses', () => {
    const draft = createEmptyAgreement('Super Admin');
    draft.secondPartyName = 'Riyadh Oud Co.';
    draft.productDescription = 'Bukhur Kalimantan Royal';
    draft.orderQuantity = '30 kg';
    draft.unitPrice = '1200';
    draft.totalPrice = '36000';
    draft.paymentTerms = '50% DP via T/T';
    draft.confidentiality = 'Kedua belah pihak menjaga kerahasiaan harga.';

    const blocks = buildInitialBlocksFromFields(draft);
    assert.ok(blocks.some((b) => b.type === 'table'));
    assert.ok(blocks.some((b) => b.type === 'article' && b.contentId.includes('50% DP')));
    assert.ok(blocks.some((b) => b.type === 'signature'));
    // Must never auto-translate Indonesian payment text into Arabic
    const paymentBlock = blocks.find((b) => b.contentId.includes('KETENTUAN PEMBAYARAN'));
    assert.ok(paymentBlock);
    assert.equal(paymentBlock.contentAr.includes('50% DP'), false);
  });

  it('tracks changed sections accurately for revision history', () => {
    const base = {
      ...createEmptyAgreement('Admin'),
      id: 'agr-1',
      version: 1,
      revisions: [],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    } as CommercialAgreement;

    const changed = diffAgreementSections(base, {
      secondPartyName: 'Makkah Heritage Trading',
      totalPrice: '75000',
      status: 'under_review',
    });

    assert.ok(changed.includes('Identitas & Alamat Para Pihak'));
    assert.ok(changed.includes('Komersial, Produk & Harga'));
    assert.ok(changed.includes('Status Perjanjian'));
  });

  it('enforces RBAC permissions across Super Admin, Admin, and Editor', () => {
    assert.equal(canRolePerform('super_admin', 'manage_users'), true);
    assert.equal(canRolePerform('admin', 'manage_users'), false);
    assert.equal(canRolePerform('admin', 'approve_agreement'), true);
    assert.equal(canRolePerform('editor', 'approve_agreement'), false);
    assert.equal(canRolePerform('editor', 'publish_product'), false);
    assert.equal(canRolePerform('editor', 'edit_content'), true);
  });

  it('filters agreements by status and query', () => {
    const a1 = {
      ...createEmptyAgreement('Admin'),
      id: 'agr-1',
      title: 'Pasokan Riyadh',
      status: 'draft',
      version: 1,
      revisions: [],
      createdAt: '',
      updatedAt: '',
    } as CommercialAgreement;
    const a2 = {
      ...createEmptyAgreement('Admin'),
      id: 'agr-2',
      title: 'Distribusi Makkah',
      status: 'internally_approved',
      version: 2,
      revisions: [],
      createdAt: '',
      updatedAt: '',
    } as CommercialAgreement;

    assert.equal(filterAgreements([a1, a2], 'internally_approved', '').length, 1);
    assert.equal(filterAgreements([a1, a2], 'all', 'riyadh')[0].id, 'agr-1');
  });
});
