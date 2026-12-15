import { INITIAL_SITE_STATE } from '../data/seedData';
import type {
  ActivityLogEntry,
  BilingualText,
  InquiryStatus,
  PartnershipInquiry,
  Product,
  SiteState,
} from '../types/site';

export const STORAGE_KEY = 'bukhur_malang_site_state_v1';
export const LANG_STORAGE_KEY = 'bukhur_malang_lang_v1';
export const ADMIN_SESSION_KEY = 'bukhur_malang_admin_session_v1';

/**
 * Repository contract designed so the local DEMO storage implementation can later
 * be swapped with Firebase Firestore + Storage + Auth without refactoring UI components.
 */
export interface SiteDataRepository {
  readonly mode: 'demo_local' | 'firebase_cloud';
  loadState(): SiteState;
  saveState(state: SiteState): void;
  resetState(): SiteState;
}

export class LocalDemoRepository implements SiteDataRepository {
  readonly mode = 'demo_local' as const;

  loadState(): SiteState {
    if (typeof window === 'undefined') {
      return structuredClone(INITIAL_SITE_STATE);
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(INITIAL_SITE_STATE);
      const parsed = JSON.parse(raw) as Partial<SiteState>;
      return {
        ...structuredClone(INITIAL_SITE_STATE),
        ...parsed,
        hero: { ...INITIAL_SITE_STATE.hero, ...(parsed.hero ?? {}) },
        companyProfile: { ...INITIAL_SITE_STATE.companyProfile, ...(parsed.companyProfile ?? {}) },
        contact: { ...INITIAL_SITE_STATE.contact, ...(parsed.contact ?? {}) },
        settings: { ...INITIAL_SITE_STATE.settings, ...(parsed.settings ?? {}) },
      };
    } catch {
      return structuredClone(INITIAL_SITE_STATE);
    }
  }

  saveState(state: SiteState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted preview browsers
    }
  }

  resetState(): SiteState {
    const fresh = structuredClone(INITIAL_SITE_STATE);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage removal errors
      }
    }
    return fresh;
  }
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function appendActivityLog(
  state: SiteState,
  actor: string,
  module: string,
  action: BilingualText,
  timestamp = new Date().toISOString()
): SiteState {
  const entry: ActivityLogEntry = {
    id: createId('act'),
    actor,
    module,
    action,
    timestamp,
  };
  return {
    ...state,
    activityLog: [entry, ...state.activityLog].slice(0, 100),
  };
}

export function addProductToState(state: SiteState, product: Omit<Product, 'id' | 'updatedAt'>, actor = 'Admin'): SiteState {
  const created: Product = {
    ...product,
    id: createId('prod'),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  const next: SiteState = {
    ...state,
    products: [created, ...state.products],
  };
  return appendActivityLog(next, actor, 'Produk', {
    id: `Menambahkan produk "${created.nameId}" (${created.code})`,
    ar: `إضافة المنتج "${created.nameAr || created.nameId}" (${created.code})`,
  });
}

export function updateProductInState(state: SiteState, updated: Product, actor = 'Admin'): SiteState {
  const next: SiteState = {
    ...state,
    products: state.products.map((item) =>
      item.id === updated.id ? { ...updated, updatedAt: new Date().toISOString().slice(0, 10) } : item
    ),
  };
  return appendActivityLog(next, actor, 'Produk', {
    id: `Memperbarui produk "${updated.nameId}"`,
    ar: `تحديث بيانات المنتج "${updated.nameAr || updated.nameId}"`,
  });
}

export function deleteProductFromState(state: SiteState, productId: string, actor = 'Admin'): SiteState {
  const target = state.products.find((p) => p.id === productId);
  const next: SiteState = {
    ...state,
    products: state.products.filter((item) => item.id !== productId),
  };
  return appendActivityLog(next, actor, 'Produk', {
    id: `Menghapus produk "${target?.nameId ?? productId}"`,
    ar: `حذف المنتج "${target?.nameAr || target?.nameId || productId}"`,
  });
}

export function submitInquiryToState(
  state: SiteState,
  payload: Omit<PartnershipInquiry, 'id' | 'status' | 'internalNotes' | 'createdAt'>
): { nextState: SiteState; inquiry: PartnershipInquiry } {
  const inquiry: PartnershipInquiry = {
    ...payload,
    id: createId('inq'),
    status: 'new',
    internalNotes: '',
    createdAt: new Date().toISOString(),
  };
  const withInquiry: SiteState = {
    ...state,
    inquiries: [inquiry, ...state.inquiries],
  };
  const nextState = appendActivityLog(withInquiry, payload.companyName || payload.fullName, 'Calon Mitra Bisnis', {
    id: `Permintaan kerja sama baru dari ${payload.companyName} (${payload.city}, ${payload.country})`,
    ar: `طلب شراكة جديد من ${payload.companyName} (${payload.city}، ${payload.country})`,
  });
  return { nextState, inquiry };
}

export function updateInquiryStatusInState(
  state: SiteState,
  inquiryId: string,
  status: InquiryStatus,
  internalNotes: string,
  actor = 'Admin'
): SiteState {
  const target = state.inquiries.find((i) => i.id === inquiryId);
  const next: SiteState = {
    ...state,
    inquiries: state.inquiries.map((item) =>
      item.id === inquiryId ? { ...item, status, internalNotes } : item
    ),
  };
  return appendActivityLog(next, actor, 'Calon Mitra Bisnis', {
    id: `Memperbarui status mitra "${target?.companyName ?? inquiryId}" menjadi ${status}`,
    ar: `تحديث حالة الشريك "${target?.companyName ?? inquiryId}" إلى ${status}`,
  });
}

export const defaultRepository = new LocalDemoRepository();
