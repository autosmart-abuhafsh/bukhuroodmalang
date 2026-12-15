import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_SITE_STATE } from '../data/seedData';
import { apiClient, type AuthStatusResponse } from '../services/apiClient';
import { LANG_STORAGE_KEY } from '../services/dataRepository';
import type {
  AdminRole,
  AdminUser,
  CommercialAgreement,
  CompanyProfile,
  GalleryItem,
  HeroContent,
  InquiryStatus,
  Language,
  LegalityDocument,
  MediaAsset,
  OfficialContact,
  PartnershipInquiry,
  Product,
  ProductionStage,
  SiteSettings,
  SiteState,
} from '../types/site';

export type AppRoute = '/' | '/legalitas' | '/admin/login' | '/admin/dashboard';

export interface AdminSession {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: AdminRole;
  signedInAt: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error';
  message: string;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  route: AppRoute;
  navigate: (path: AppRoute, hash?: string) => void;
  state: SiteState;
  loadingSite: boolean;
  preselectedProduct: string;
  setPreselectedProduct: (productName: string) => void;
  // Auth (Bearer token kept strictly in JS memory, never localStorage)
  authStatus: AuthStatusResponse | null;
  adminSession: AdminSession | null;
  setupFirstAdmin: (payload: { name: string; username?: string; email: string; password: string }) => Promise<void>;
  loginAdmin: (payload: { identifier: string; password: string }) => Promise<void>;
  signOutAdmin: () => Promise<void>;
  refreshAdminState: () => Promise<void>;
  // Notifications
  toasts: ToastItem[];
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
  dismissToast: (id: string) => void;
  // Public Inquiry
  submitInquiry: (
    payload: Omit<PartnershipInquiry, 'id' | 'status' | 'internalNotes' | 'createdAt'>
  ) => Promise<void>;
  // Protected Backend CRUD
  saveCompanyProfile: (profile: CompanyProfile) => Promise<void>;
  saveHeroContent: (hero: HeroContent) => Promise<void>;
  saveProductionStages: (stages: ProductionStage[]) => Promise<void>;
  saveContact: (contact: OfficialContact) => Promise<void>;
  addProduct: (product: Omit<Product, 'id' | 'updatedAt'>) => Promise<Product>;
  updateProduct: (product: Product) => Promise<Product>;
  deleteProduct: (productId: string) => Promise<void>;
  uploadMediaFile: (payload: { fileName: string; mimeType: string; base64Data: string }) => Promise<MediaAsset>;
  replaceMediaFile: (
    mediaId: string,
    payload: { fileName: string; mimeType: string; base64Data: string }
  ) => Promise<MediaAsset>;
  deleteMediaAsset: (mediaId: string) => Promise<void>;
  addGalleryItem: (item: Omit<GalleryItem, 'id'>) => Promise<GalleryItem>;
  deleteGalleryItem: (galleryId: string) => Promise<void>;
  updateLegalityDoc: (docId: string, patch: Partial<LegalityDocument>) => Promise<LegalityDocument>;
  updateInquiryStatus: (id: string, status: InquiryStatus, notes: string) => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
  createAgreement: (payload: Partial<CommercialAgreement>) => Promise<CommercialAgreement>;
  updateAgreement: (id: string, patch: Partial<CommercialAgreement>) => Promise<CommercialAgreement>;
  uploadSignedAgreementDocument: (
    agreementId: string,
    payload: { fileName: string; mimeType: string; base64Data: string; signedDateNote: string }
  ) => Promise<CommercialAgreement>;
  downloadSignedAgreementDocument: (agreementId: string, fileName: string) => Promise<void>;
  deleteAgreement: (agreementId: string) => Promise<void>;
  saveSettings: (settings: SiteSettings & { appsScriptSecret?: string }) => Promise<void>;
  testAppsScriptConnection: (payload: { webAppUrl?: string; apiSecret?: string }) => Promise<{ message: string; spreadsheetUrl?: string }>;
  pushToAppsScript: (payload: { webAppUrl?: string; apiSecret?: string }) => Promise<{ spreadsheetUrl?: string }>;
  pullFromAppsScript: (payload: { webAppUrl?: string; apiSecret?: string }) => Promise<void>;
  addAdminUser: (payload: {
    name: string;
    username?: string;
    email: string;
    password: string;
    role: AdminRole;
  }) => Promise<AdminUser>;
  updateAdminUser: (
    userId: string,
    patch: { role?: AdminRole; status?: 'active' | 'inactive' }
  ) => Promise<AdminUser>;
}

const AppContext = createContext<AppContextValue | null>(null);

function getRouterBase(): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  return base === '/' ? '' : base;
}

function normalizeRoute(pathname: string, hash = ''): AppRoute {
  // Support hash route fallback (#/admin/login, #/legalitas) for static hosts like github.io
  if (hash.startsWith('#/')) {
    const hashRoute = hash.slice(1).replace(/\/+$/, '') || '/';
    if (hashRoute === '/legalitas') return '/legalitas';
    if (hashRoute === '/admin/login') return '/admin/login';
    if (hashRoute === '/admin/dashboard') return '/admin/dashboard';
  }
  const base = getRouterBase();
  let stripped = pathname;
  if (base && stripped.startsWith(base)) {
    stripped = stripped.slice(base.length) || '/';
  }
  const clean = stripped.replace(/\/+$/, '') || '/';
  if (clean === '/legalitas') return '/legalitas';
  if (clean === '/admin/login') return '/admin/login';
  if (clean === '/admin/dashboard') return '/admin/dashboard';
  return '/';
}

function readStoredLang(): Language {
  if (typeof window === 'undefined') return 'id';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'ar' ? 'ar' : 'id';
  } catch {
    return 'id';
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => readStoredLang());
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname, window.location.hash) : '/'
  );
  // Public baseline initialized with seed shape while /api/public/site hydrates immediately
  const [state, setState] = useState<SiteState>(() => ({
    ...structuredClone(INITIAL_SITE_STATE),
    agreements: [],
    inquiries: [],
    users: [],
    activityLog: [],
  }));
  const [loadingSite, setLoadingSite] = useState(true);
  const [preselectedProduct, setPreselectedProduct] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  // Session token is kept strictly in memory (NEVER localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const notifySuccess = useCallback((message: string) => pushToast('success', message), [pushToast]);
  const notifyError = useCallback((message: string) => pushToast('error', message), [pushToast]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors for language preference
    }
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname, window.location.hash));
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  // Load sanitized public payload + auth setup status on mount
  const loadPublicSite = useCallback(async () => {
    try {
      const publicPayload = await apiClient.getPublicSite();
      setState((prev) => ({
        ...prev,
        ...publicPayload,
      }));
    } catch {
      // Retain seed baseline if network transiently fails
    } finally {
      setLoadingSite(false);
    }
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await apiClient.getAuthStatus();
      setAuthStatus(status);
    } catch {
      // Ignore transient auth status check failures
    }
  }, []);

  useEffect(() => {
    void loadPublicSite();
    void loadAuthStatus();
  }, [loadPublicSite, loadAuthStatus]);

  const setLang = useCallback((nextLang: Language) => setLangState(nextLang), []);
  const toggleLang = useCallback(() => setLangState((prev) => (prev === 'id' ? 'ar' : 'id')), []);

  const navigate = useCallback((path: AppRoute, hash?: string) => {
    const base = getRouterBase();
    const fullPath = base ? `${base}${path}` : path;
    const targetUrl = hash ? `${fullPath}#${hash}` : fullPath;
    if (window.location.pathname !== fullPath || (hash && window.location.hash !== `#${hash}`)) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(path);
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const requireToken = useCallback((): string => {
    if (!authToken) {
      throw new Error('Sesi Admin telah berakhir. Silakan login kembali.');
    }
    return authToken;
  }, [authToken]);

  const refreshAdminState = useCallback(
    async (explicitToken?: string) => {
      const token = explicitToken || authToken;
      if (!token) return;
      const fullState = await apiClient.getAdminState(token);
      setState(fullState);
    },
    [authToken]
  );

  const setupFirstAdmin = useCallback(
    async (payload: { name: string; username?: string; email: string; password: string }) => {
      try {
        const res = await apiClient.setupFirstAdmin(payload);
        setAuthToken(res.token);
        setAdminSession({ ...res.user, signedInAt: new Date().toISOString() });
        setAuthStatus({ needsSetup: false, envPasscodeConfigured: false, storageMode: 'server_persistent' });
        await refreshAdminState(res.token);
        notifySuccess('Akun Super Admin berhasil dibuat dan diaktifkan.');
        navigate('/admin/dashboard');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membuat akun Super Admin.';
        notifyError(msg);
        throw err;
      }
    },
    [navigate, notifyError, notifySuccess, refreshAdminState]
  );

  const loginAdmin = useCallback(
    async (payload: { identifier: string; password: string }) => {
      try {
        const res = await apiClient.login(payload);
        setAuthToken(res.token);
        setAdminSession({ ...res.user, signedInAt: new Date().toISOString() });
        await refreshAdminState(res.token);
        notifySuccess(`Selamat datang, ${res.user.name}.`);
        navigate('/admin/dashboard');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Login gagal.';
        notifyError(msg);
        throw err;
      }
    },
    [navigate, notifyError, notifySuccess, refreshAdminState]
  );

  const signOutAdmin = useCallback(async () => {
    if (authToken) {
      try {
        await apiClient.logout(authToken);
      } catch {
        // Proceed with client logout even if server token already expired
      }
    }
    setAuthToken(null);
    setAdminSession(null);
    setState((prev) => ({
      ...prev,
      agreements: [],
      inquiries: [],
      users: [],
      activityLog: [],
    }));
    await loadPublicSite();
    notifySuccess('Anda telah keluar dari Dashboard Admin.');
    navigate('/admin/login');
  }, [authToken, loadPublicSite, navigate, notifySuccess]);

  const submitInquiry = useCallback(
    async (payload: Omit<PartnershipInquiry, 'id' | 'status' | 'internalNotes' | 'createdAt'>) => {
      try {
        await apiClient.submitPublicInquiry(payload);
        notifySuccess(
          lang === 'ar'
            ? 'تم إرسال طلب الشراكة بنجاح وحفظه في النظام.'
            : 'Permintaan kerja sama Anda berhasil dikirim dan tersimpan di sistem.'
        );
        if (authToken) {
          await refreshAdminState();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengirim permintaan kerja sama.';
        notifyError(msg);
        throw err;
      }
    },
    [authToken, lang, notifyError, notifySuccess, refreshAdminState]
  );

  const saveCompanyProfile = useCallback(
    async (profile: CompanyProfile) => {
      try {
        await apiClient.updateCompanyProfile(requireToken(), profile);
        await refreshAdminState();
        notifySuccess('Profil Perusahaan berhasil disimpan dan dipublikasikan.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menyimpan profil perusahaan.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const saveHeroContent = useCallback(
    async (hero: HeroContent) => {
      try {
        await apiClient.updateHero(requireToken(), hero);
        await refreshAdminState();
        notifySuccess('Konten Hero Website berhasil diperbarui.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal memperbarui konten Hero.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const saveProductionStages = useCallback(
    async (stages: ProductionStage[]) => {
      try {
        await apiClient.updateProduction(requireToken(), stages);
        await refreshAdminState();
        notifySuccess('Tahapan proses produksi berhasil disimpan.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menyimpan proses produksi.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const saveContact = useCallback(
    async (contact: OfficialContact) => {
      try {
        await apiClient.updateContact(requireToken(), contact);
        await refreshAdminState();
        notifySuccess('Informasi kontak resmi berhasil disimpan.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menyimpan kontak resmi.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const addProduct = useCallback(
    async (product: Omit<Product, 'id' | 'updatedAt'>) => {
      try {
        const created = await apiClient.createProduct(requireToken(), product);
        await refreshAdminState();
        notifySuccess(`Produk "${created.nameId}" berhasil ditambahkan.`);
        return created;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menambahkan produk.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const updateProduct = useCallback(
    async (product: Product) => {
      try {
        const updated = await apiClient.updateProduct(requireToken(), product);
        await refreshAdminState();
        notifySuccess(`Produk "${updated.nameId}" berhasil diperbarui.`);
        return updated;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal memperbarui produk.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      try {
        await apiClient.deleteProduct(requireToken(), productId);
        await refreshAdminState();
        notifySuccess('Produk berhasil dihapus dari katalog.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menghapus produk.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const uploadMediaFile = useCallback(
    async (payload: { fileName: string; mimeType: string; base64Data: string }) => {
      try {
        const asset = await apiClient.uploadMedia(requireToken(), payload);
        await refreshAdminState();
        notifySuccess(`Berkas "${asset.name}" berhasil diunggah ke server.`);
        return asset;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal mengunggah berkas media.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const replaceMediaFile = useCallback(
    async (mediaId: string, payload: { fileName: string; mimeType: string; base64Data: string }) => {
      try {
        const asset = await apiClient.replaceMedia(requireToken(), mediaId, payload);
        await refreshAdminState();
        notifySuccess(`Berkas "${asset.name}" berhasil diganti.`);
        return asset;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal mengganti berkas media.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const deleteMediaAsset = useCallback(
    async (mediaId: string) => {
      try {
        await apiClient.deleteMedia(requireToken(), mediaId);
        await refreshAdminState();
        notifySuccess('Berkas media berhasil dihapus.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menghapus berkas media.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const addGalleryItem = useCallback(
    async (item: Omit<GalleryItem, 'id'>) => {
      try {
        const created = await apiClient.createGalleryItem(requireToken(), item);
        await refreshAdminState();
        notifySuccess(`Item galeri "${created.title.id}" berhasil ditambahkan.`);
        return created;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menambahkan item galeri.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const deleteGalleryItem = useCallback(
    async (galleryId: string) => {
      try {
        await apiClient.deleteGalleryItem(requireToken(), galleryId);
        await refreshAdminState();
        notifySuccess('Item galeri berhasil dihapus.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menghapus item galeri.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const updateLegalityDoc = useCallback(
    async (docId: string, patch: Partial<LegalityDocument>) => {
      try {
        const updated = await apiClient.updateLegalityDocument(requireToken(), docId, patch);
        await refreshAdminState();
        notifySuccess(`Dokumen legalitas "${updated.title.id}" berhasil diperbarui.`);
        return updated;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal memperbarui dokumen legalitas.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const updateInquiryStatus = useCallback(
    async (id: string, status: InquiryStatus, notes: string) => {
      try {
        await apiClient.updateInquiry(requireToken(), id, { status, internalNotes: notes });
        await refreshAdminState();
        notifySuccess('Status & catatan calon mitra berhasil disimpan.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal memperbarui status calon mitra.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const deleteInquiry = useCallback(
    async (id: string) => {
      try {
        await apiClient.deleteInquiry(requireToken(), id);
        await refreshAdminState();
        notifySuccess('Data calon mitra berhasil dihapus.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menghapus data calon mitra.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const createAgreement = useCallback(
    async (payload: Partial<CommercialAgreement>) => {
      try {
        const created = await apiClient.createAgreement(requireToken(), payload);
        await refreshAdminState();
        notifySuccess(`Perjanjian "${created.title}" berhasil dibuat (Versi 1).`);
        return created;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal membuat perjanjian baru.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const updateAgreement = useCallback(
    async (id: string, patch: Partial<CommercialAgreement>) => {
      try {
        const updated = await apiClient.updateAgreement(requireToken(), id, patch);
        await refreshAdminState();
        notifySuccess(`Perjanjian "${updated.title}" tersimpan (Versi ${updated.version}).`);
        return updated;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan perjanjian.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const uploadSignedAgreementDocument = useCallback(
    async (
      agreementId: string,
      payload: { fileName: string; mimeType: string; base64Data: string; signedDateNote: string }
    ) => {
      try {
        const updated = await apiClient.uploadSignedDocument(requireToken(), agreementId, payload);
        await refreshAdminState();
        notifySuccess('Dokumen final bertanda tangan berhasil diunggah ke arsip privat.');
        return updated;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal mengunggah dokumen final bertanda tangan.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const downloadSignedAgreementDocument = useCallback(
    async (agreementId: string, fileName: string) => {
      try {
        await apiClient.downloadSignedDocument(requireToken(), agreementId, fileName);
        notifySuccess(`Mengunduh dokumen "${fileName}".`);
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal mengunduh dokumen final.');
        throw err;
      }
    },
    [notifyError, notifySuccess, requireToken]
  );

  const deleteAgreement = useCallback(
    async (agreementId: string) => {
      try {
        await apiClient.deleteAgreement(requireToken(), agreementId);
        await refreshAdminState();
        notifySuccess('Perjanjian berhasil dihapus.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menghapus perjanjian.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const saveSettings = useCallback(
    async (settings: SiteSettings & { appsScriptSecret?: string }) => {
      try {
        await apiClient.updateSettings(requireToken(), settings);
        await refreshAdminState();
        notifySuccess('Pengaturan website & database berhasil disimpan.');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan website.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const testAppsScriptConnection = useCallback(
    async (payload: { webAppUrl?: string; apiSecret?: string }) => {
      try {
        const res = await apiClient.testAppsScript(requireToken(), payload);
        notifySuccess(res.message);
        return { message: res.message, spreadsheetUrl: res.spreadsheetUrl };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Uji koneksi Google Apps Script gagal.';
        notifyError(msg);
        throw err;
      }
    },
    [notifyError, notifySuccess, requireToken]
  );

  const pushToAppsScript = useCallback(
    async (payload: { webAppUrl?: string; apiSecret?: string }) => {
      try {
        const res = await apiClient.pushAppsScript(requireToken(), payload);
        await refreshAdminState();
        notifySuccess('Seluruh database berhasil di-Push ke Google Sheets (Apps Script).');
        return { spreadsheetUrl: res.spreadsheetUrl };
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Push ke Google Apps Script gagal.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const pullFromAppsScript = useCallback(
    async (payload: { webAppUrl?: string; apiSecret?: string }) => {
      try {
        await apiClient.pullAppsScript(requireToken(), payload);
        await refreshAdminState();
        notifySuccess('Database terbaru berhasil di-Pull dari Google Sheets (Apps Script).');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Pull dari Google Apps Script gagal.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const addAdminUser = useCallback(
    async (payload: { name: string; username?: string; email: string; password: string; role: AdminRole }) => {
      try {
        const user = await apiClient.createUser(requireToken(), payload);
        await refreshAdminState();
        notifySuccess(`Pengguna "${user.name}" (ID: ${user.username || user.email}) berhasil ditambahkan.`);
        return user;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal menambahkan pengguna.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  const updateAdminUser = useCallback(
    async (userId: string, patch: { role?: AdminRole; status?: 'active' | 'inactive' }) => {
      try {
        const user = await apiClient.updateUser(requireToken(), userId, patch);
        await refreshAdminState();
        notifySuccess(`Akun "${user.email}" berhasil diperbarui.`);
        return user;
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Gagal memperbarui akun pengguna.');
        throw err;
      }
    },
    [notifyError, notifySuccess, refreshAdminState, requireToken]
  );

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        route,
        navigate,
        state,
        loadingSite,
        preselectedProduct,
        setPreselectedProduct,
        authStatus,
        adminSession,
        setupFirstAdmin,
        loginAdmin,
        signOutAdmin,
        refreshAdminState,
        toasts,
        notifySuccess,
        notifyError,
        dismissToast,
        submitInquiry,
        saveCompanyProfile,
        saveHeroContent,
        saveProductionStages,
        saveContact,
        addProduct,
        updateProduct,
        deleteProduct,
        uploadMediaFile,
        replaceMediaFile,
        deleteMediaAsset,
        addGalleryItem,
        deleteGalleryItem,
        updateLegalityDoc,
        updateInquiryStatus,
        deleteInquiry,
        createAgreement,
        updateAgreement,
        uploadSignedAgreementDocument,
        downloadSignedAgreementDocument,
        deleteAgreement,
        saveSettings,
        testAppsScriptConnection,
        pushToAppsScript,
        pullFromAppsScript,
        addAdminUser,
        updateAdminUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
