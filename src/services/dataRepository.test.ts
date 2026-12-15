import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SITE_STATE } from '../data/seedData';
import {
  addProductToState,
  deleteProductFromState,
  submitInquiryToState,
  updateInquiryStatusInState,
  updateProductInState,
} from './dataRepository';

test('product CRUD mutations update products list and record activity log', () => {
  const base = structuredClone(INITIAL_SITE_STATE);
  const afterAdd = addProductToState(
    base,
    {
      code: 'BM-TEST-101',
      nameId: 'Bukhur Uji Coba',
      nameAr: 'بخور تجريبي',
      category: 'bukhur_kalimantan',
      imageUrl: base.products[0].imageUrl,
      description: { id: 'Deskripsi uji', ar: 'وصف تجريبي' },
      specifications: { id: 'Spek uji', ar: 'مواصفات' },
      origin: { id: 'Kalimantan', ar: 'كاليمانتان' },
      aromaProfile: { id: 'Kayu hangat', ar: 'خشبي دافئ' },
      packagingSize: { id: '100g', ar: '100 غرام' },
      moq: { id: '10 kg', ar: '10 كجم' },
      published: true,
      isDemo: true,
    },
    'Admin Uji'
  );

  assert.equal(afterAdd.products.length, base.products.length + 1);
  assert.equal(afterAdd.products[0].code, 'BM-TEST-101');
  assert.equal(afterAdd.activityLog.length, base.activityLog.length + 1);

  const createdId = afterAdd.products[0].id;
  const afterUpdate = updateProductInState(
    afterAdd,
    { ...afterAdd.products[0], published: false, nameId: 'Bukhur Diperbarui' },
    'Admin Uji'
  );
  assert.equal(afterUpdate.products[0].published, false);
  assert.equal(afterUpdate.products[0].nameId, 'Bukhur Diperbarui');

  const afterDelete = deleteProductFromState(afterUpdate, createdId, 'Admin Uji');
  assert.equal(afterDelete.products.length, base.products.length);
});

test('submitting and updating partnership inquiries tracks leads end-to-end', () => {
  const base = structuredClone(INITIAL_SITE_STATE);
  const { nextState, inquiry } = submitInquiryToState(base, {
    fullName: 'Faisal Al-Harbi',
    companyName: 'Makkah Oud House',
    country: 'Saudi Arabia',
    city: 'Makkah',
    email: 'faisal@makkahoud.sa',
    whatsapp: '+966501112233',
    businessType: 'Distributor',
    productInterest: 'Kayu Gaharu Kalimantan Natural Chips',
    estimatedOrder: '25 kg',
    partnershipType: 'Distribusi',
    message: 'Tertarik diskusi distribusi Makkah.',
    language: 'ar',
  });

  assert.equal(nextState.inquiries.length, base.inquiries.length + 1);
  assert.equal(nextState.inquiries[0].id, inquiry.id);
  assert.equal(nextState.inquiries[0].status, 'new');

  const reviewed = updateInquiryStatusInState(nextState, inquiry.id, 'negotiation', 'Sampel dijadwalkan', 'Admin');
  assert.equal(reviewed.inquiries[0].status, 'negotiation');
  assert.equal(reviewed.inquiries[0].internalNotes, 'Sampel dijadwalkan');
});
