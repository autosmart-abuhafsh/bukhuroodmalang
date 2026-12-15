import type { GalleryCategory, GalleryItem, Language, Product, ProductCategory } from '../types/site';

export interface PartnershipFormValues {
  fullName: string;
  companyName: string;
  country: string;
  city: string;
  email: string;
  whatsapp: string;
  businessType: string;
  productInterest: string;
  estimatedOrder: string;
  partnershipType: string;
  message: string;
}

export type PartnershipFormErrors = Partial<Record<keyof PartnershipFormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeWhatsappDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function validatePartnershipForm(
  values: PartnershipFormValues,
  errorMessages: Record<keyof Omit<PartnershipFormValues, 'message'>, string>
): PartnershipFormErrors {
  const errors: PartnershipFormErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = errorMessages.fullName;
  }
  if (values.companyName.trim().length < 2) {
    errors.companyName = errorMessages.companyName;
  }
  if (values.country.trim().length < 2) {
    errors.country = errorMessages.country;
  }
  if (values.city.trim().length < 2) {
    errors.city = errorMessages.city;
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = errorMessages.email;
  }
  const digits = normalizeWhatsappDigits(values.whatsapp);
  if (digits.length < 8 || digits.length > 16) {
    errors.whatsapp = errorMessages.whatsapp;
  }
  if (!values.businessType.trim()) {
    errors.businessType = errorMessages.businessType;
  }
  if (!values.productInterest.trim()) {
    errors.productInterest = errorMessages.productInterest;
  }
  if (!values.estimatedOrder.trim()) {
    errors.estimatedOrder = errorMessages.estimatedOrder;
  }
  if (!values.partnershipType.trim()) {
    errors.partnershipType = errorMessages.partnershipType;
  }

  return errors;
}

export function filterPublicProducts(
  products: Product[],
  category: ProductCategory | 'all',
  query: string
): Product[] {
  const normalized = query.trim().toLowerCase();
  return products.filter((item) => {
    if (!item.published) return false;
    if (category !== 'all' && item.category !== category) return false;
    if (!normalized) return true;
    const haystack = [
      item.nameId,
      item.nameAr,
      item.code,
      item.description.id,
      item.description.ar,
      item.aromaProfile.id,
      item.aromaProfile.ar,
      item.origin.id,
      item.origin.ar,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function filterGalleryItems(items: GalleryItem[], category: GalleryCategory | 'all'): GalleryItem[] {
  if (category === 'all') return items;
  return items.filter((item) => item.category === category);
}

export function formatShortDate(iso: string, lang: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
