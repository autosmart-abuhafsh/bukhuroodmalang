import type {
  AdminRole,
  AdminUser,
  CommercialAgreement,
  CompanyProfile,
  GalleryItem,
  HeroContent,
  InquiryStatus,
  LegalityDocument,
  MediaAsset,
  OfficialContact,
  PartnershipInquiry,
  Product,
  ProductionStage,
  PublicSitePayload,
  SiteSettings,
  SiteState,
} from '../types/site';

export interface AuthStatusResponse {
  needsSetup: boolean;
  envPasscodeConfigured: boolean;
  storageMode: 'server_persistent';
}

export interface AuthUserPayload {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: AdminRole;
}

export interface AuthLoginResponse {
  token: string;
  user: AuthUserPayload;
}

async function apiRequest<T>(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' && data.error) ||
      `Permintaan gagal (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas dari perangkat Anda.'));
    reader.readAsDataURL(file);
  });
}

export const apiClient = {
  // Public endpoints
  getPublicSite(): Promise<PublicSitePayload> {
    return apiRequest<PublicSitePayload>('/api/public/site');
  },

  submitPublicInquiry(
    payload: Omit<PartnershipInquiry, 'id' | 'status' | 'internalNotes' | 'createdAt'>
  ): Promise<{ ok: boolean; id: string }> {
    return apiRequest<{ ok: boolean; id: string }>('/api/public/inquiries', {
      method: 'POST',
      body: payload,
    });
  },

  // Auth endpoints
  getAuthStatus(): Promise<AuthStatusResponse> {
    return apiRequest<AuthStatusResponse>('/api/auth/status');
  },

  setupFirstAdmin(payload: {
    name: string;
    username?: string;
    email: string;
    password: string;
  }): Promise<AuthLoginResponse> {
    return apiRequest<AuthLoginResponse>('/api/auth/setup', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: { identifier: string; password: string }): Promise<AuthLoginResponse> {
    return apiRequest<AuthLoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { identifier: payload.identifier, email: payload.identifier, password: payload.password },
    });
  },

  logout(token: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      token,
    });
  },

  // Protected Admin State
  getAdminState(token: string): Promise<SiteState> {
    return apiRequest<SiteState>('/api/admin/state', { token });
  },

  updateCompanyProfile(token: string, profile: CompanyProfile): Promise<CompanyProfile> {
    return apiRequest<CompanyProfile>('/api/admin/company-profile', {
      method: 'PUT',
      token,
      body: profile,
    });
  },

  updateHero(token: string, hero: HeroContent): Promise<HeroContent> {
    return apiRequest<HeroContent>('/api/admin/hero', {
      method: 'PUT',
      token,
      body: hero,
    });
  },

  updateProduction(token: string, stages: ProductionStage[]): Promise<ProductionStage[]> {
    return apiRequest<ProductionStage[]>('/api/admin/production', {
      method: 'PUT',
      token,
      body: { stages },
    });
  },

  updateContact(token: string, contact: OfficialContact): Promise<OfficialContact> {
    return apiRequest<OfficialContact>('/api/admin/contact', {
      method: 'PUT',
      token,
      body: contact,
    });
  },

  // Products
  createProduct(token: string, product: Omit<Product, 'id' | 'updatedAt'>): Promise<Product> {
    return apiRequest<Product>('/api/admin/products', {
      method: 'POST',
      token,
      body: product,
    });
  },

  updateProduct(token: string, product: Product): Promise<Product> {
    return apiRequest<Product>(`/api/admin/products/${encodeURIComponent(product.id)}`, {
      method: 'PUT',
      token,
      body: product,
    });
  },

  deleteProduct(token: string, productId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      token,
    });
  },

  // Media Uploads
  uploadMedia(
    token: string,
    payload: { fileName: string; mimeType: string; base64Data: string }
  ): Promise<MediaAsset> {
    return apiRequest<MediaAsset>('/api/admin/media/upload', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  replaceMedia(
    token: string,
    mediaId: string,
    payload: { fileName: string; mimeType: string; base64Data: string }
  ): Promise<MediaAsset> {
    return apiRequest<MediaAsset>(`/api/admin/media/${encodeURIComponent(mediaId)}/replace`, {
      method: 'PUT',
      token,
      body: payload,
    });
  },

  deleteMedia(token: string, mediaId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
      token,
    });
  },

  // Gallery
  createGalleryItem(token: string, item: Omit<GalleryItem, 'id'>): Promise<GalleryItem> {
    return apiRequest<GalleryItem>('/api/admin/gallery', {
      method: 'POST',
      token,
      body: item,
    });
  },

  deleteGalleryItem(token: string, galleryId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(`/api/admin/gallery/${encodeURIComponent(galleryId)}`, {
      method: 'DELETE',
      token,
    });
  },

  // Legality
  updateLegalityDocument(
    token: string,
    docId: string,
    patch: Partial<LegalityDocument>
  ): Promise<LegalityDocument> {
    return apiRequest<LegalityDocument>(`/api/admin/legality/${encodeURIComponent(docId)}`, {
      method: 'PUT',
      token,
      body: patch,
    });
  },

  // Partner Leads
  updateInquiry(
    token: string,
    inquiryId: string,
    patch: { status: InquiryStatus; internalNotes: string }
  ): Promise<PartnershipInquiry> {
    return apiRequest<PartnershipInquiry>(`/api/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
      method: 'PUT',
      token,
      body: patch,
    });
  },

  deleteInquiry(token: string, inquiryId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(`/api/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
      method: 'DELETE',
      token,
    });
  },

  // Private Agreements Management
  createAgreement(token: string, payload: Partial<CommercialAgreement>): Promise<CommercialAgreement> {
    return apiRequest<CommercialAgreement>('/api/admin/agreements', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  updateAgreement(
    token: string,
    agreementId: string,
    patch: Partial<CommercialAgreement>
  ): Promise<CommercialAgreement> {
    return apiRequest<CommercialAgreement>(`/api/admin/agreements/${encodeURIComponent(agreementId)}`, {
      method: 'PUT',
      token,
      body: patch,
    });
  },

  uploadSignedDocument(
    token: string,
    agreementId: string,
    payload: { fileName: string; mimeType: string; base64Data: string; signedDateNote: string }
  ): Promise<CommercialAgreement> {
    return apiRequest<CommercialAgreement>(
      `/api/admin/agreements/${encodeURIComponent(agreementId)}/signed-document`,
      {
        method: 'POST',
        token,
        body: payload,
      }
    );
  },

  async downloadSignedDocument(token: string, agreementId: string, fallbackFileName: string): Promise<void> {
    const res = await fetch(`/api/admin/agreements/${encodeURIComponent(agreementId)}/signed-document`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      let errMsg = `Gagal mengunduh dokumen (HTTP ${res.status})`;
      try {
        const data = (await res.json()) as { error?: string };
        if (data.error) errMsg = data.error;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(errMsg);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fallbackFileName || 'perjanjian-final-bertanda-tangan.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  deleteAgreement(token: string, agreementId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(`/api/admin/agreements/${encodeURIComponent(agreementId)}`, {
      method: 'DELETE',
      token,
    });
  },

  // Settings, Google Apps Script Sync & Users
  updateSettings(token: string, settings: SiteSettings & { appsScriptSecret?: string }): Promise<SiteSettings> {
    return apiRequest<SiteSettings>('/api/admin/settings', {
      method: 'PUT',
      token,
      body: settings,
    });
  },

  testAppsScript(
    token: string,
    payload: { webAppUrl?: string; apiSecret?: string }
  ): Promise<{ ok: boolean; message: string; spreadsheetUrl?: string; counts?: Record<string, number> }> {
    return apiRequest('/api/admin/apps-script/test', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  pushAppsScript(
    token: string,
    payload: { webAppUrl?: string; apiSecret?: string }
  ): Promise<{ ok: boolean; syncedAt: string; spreadsheetUrl?: string; summary?: Record<string, number> }> {
    return apiRequest('/api/admin/apps-script/push', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  pullAppsScript(
    token: string,
    payload: { webAppUrl?: string; apiSecret?: string }
  ): Promise<{ ok: boolean; pulledAt: string }> {
    return apiRequest('/api/admin/apps-script/pull', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  createUser(
    token: string,
    payload: { name: string; username?: string; email: string; password: string; role: AdminRole }
  ): Promise<AdminUser> {
    return apiRequest<AdminUser>('/api/admin/users', {
      method: 'POST',
      token,
      body: payload,
    });
  },

  updateUser(
    token: string,
    userId: string,
    patch: { role?: AdminRole; status?: 'active' | 'inactive' }
  ): Promise<AdminUser> {
    return apiRequest<AdminUser>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      token,
      body: patch,
    });
  },
};
