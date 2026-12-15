import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterGalleryItems,
  filterPublicProducts,
  normalizeWhatsappDigits,
  validatePartnershipForm,
} from './validators';
import { INITIAL_SITE_STATE } from '../data/seedData';
import { UI_TRANSLATIONS } from '../data/translations';

test('validatePartnershipForm rejects empty required fields', () => {
  const errors = validatePartnershipForm(
    {
      fullName: '',
      companyName: '',
      country: '',
      city: '',
      email: 'not-an-email',
      whatsapp: '123',
      businessType: '',
      productInterest: '',
      estimatedOrder: '',
      partnershipType: '',
      message: '',
    },
    UI_TRANSLATIONS.id.form.errors
  );

  assert.ok(errors.fullName);
  assert.ok(errors.companyName);
  assert.ok(errors.country);
  assert.ok(errors.city);
  assert.ok(errors.email);
  assert.ok(errors.whatsapp);
  assert.ok(errors.businessType);
  assert.ok(errors.productInterest);
  assert.ok(errors.estimatedOrder);
  assert.ok(errors.partnershipType);
});

test('validatePartnershipForm accepts valid Saudi B2B inquiry', () => {
  const errors = validatePartnershipForm(
    {
      fullName: 'Abdullah Al-Qahtani',
      companyName: 'Riyadh Royal Oud Trading',
      country: 'Saudi Arabia',
      city: 'Riyadh',
      email: 'procurement@riyadhoud.sa',
      whatsapp: '+966 55 123 4567',
      businessType: 'Importir',
      productInterest: 'Bukhur Kalimantan Royal Selection',
      estimatedOrder: '50 kg / kuartal',
      partnershipType: 'Kerja Sama Impor',
      message: 'Mohon kirim katalog sampel dan penawaran FOB.',
    },
    UI_TRANSLATIONS.id.form.errors
  );

  assert.deepEqual(errors, {});
  assert.equal(normalizeWhatsappDigits('+966 55 123 4567'), '966551234567');
});

test('filterPublicProducts excludes draft products and matches bilingual search queries', () => {
  const withDraft = [
    ...INITIAL_SITE_STATE.products,
    {
      ...INITIAL_SITE_STATE.products[0],
      id: 'draft-1',
      code: 'BM-DRAFT-999',
      nameId: 'Produk Draft Internal',
      nameAr: 'مسودة منتج داخلي',
      published: false,
    },
  ];

  const allPublished = filterPublicProducts(withDraft, 'all', '');
  assert.equal(allPublished.length, INITIAL_SITE_STATE.products.length);
  assert.equal(allPublished.some((p) => p.id === 'draft-1'), false);

  const arabicSearch = filterPublicProducts(withDraft, 'all', 'الخلطة الذهبية');
  assert.equal(arabicSearch.length, 1);
  assert.equal(arabicSearch[0].id, 'prod-3');

  const categoryOnly = filterPublicProducts(withDraft, 'oud_chips', '');
  assert.equal(categoryOnly.length, 1);
  assert.equal(categoryOnly[0].id, 'prod-2');
});

test('filterGalleryItems filters accurately by category', () => {
  const videos = filterGalleryItems(INITIAL_SITE_STATE.gallery, 'official_video');
  assert.equal(videos.length, 1);
  assert.equal(videos[0].mediaType, 'video');

  const all = filterGalleryItems(INITIAL_SITE_STATE.gallery, 'all');
  assert.equal(all.length, INITIAL_SITE_STATE.gallery.length);
});
