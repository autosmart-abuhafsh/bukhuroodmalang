import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_SITE_STATE } from '../src/data/seedData';
import type {
  AdminRole,
  AgreementStatus,
  CommercialAgreement,
  GalleryItem,
  InquiryStatus,
  LegalityDocument,
  Product,
} from '../src/types/site';
import { diffAgreementSections } from '../src/utils/agreementUtils';
import { parseAppsScriptResponseText, validateAppsScriptWebAppUrl } from '../src/utils/appsScriptValidation';
import {
  type AuthenticatedRequest,
  extractBearerToken,
  findAccountByIdentifier,
  hasEnvAdminPasscode,
  hashPassword,
  normalizeUsername,
  requireAuth,
  requireRoles,
  revokeSessionToken,
  signSessionToken,
  verifyPassword,
  verifyServerPasscode,
} from './auth';
import {
  PRIVATE_UPLOADS_DIR,
  PUBLIC_UPLOADS_DIR,
  buildPublicSitePayload,
  deletePrivateSignedDocument,
  deletePublicUploadByUrl,
  loadDatabase,
  resolveConfinedFile,
  saveDatabase,
  savePrivateSignedDocument,
  savePublicUpload,
} from './storage';

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function logActivity(
  db: ReturnType<typeof loadDatabase>,
  actor: string,
  moduleName: string,
  idText: string,
  arText: string
): void {
  db.site.activityLog = [
    {
      id: createId('act'),
      actor,
      module: moduleName,
      action: { id: idText, ar: arText },
      timestamp: new Date().toISOString(),
    },
    ...db.site.activityLog,
  ].slice(0, 150);
}

const VALID_STATUSES: AgreementStatus[] = [
  'draft',
  'under_review',
  'needs_revision',
  'internally_approved',
  'sent_to_partner',
  'signed',
  'completed',
  'cancelled',
  'archived',
];

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  // Publicly uploaded media (images/videos/public docs) — strictly confined, never private agreements
  app.use(
    ['/uploads/public', '/api/uploads/public'],
    express.static(PUBLIC_UPLOADS_DIR, {
      dotfiles: 'deny',
      index: false,
    })
  );

  // =========================================================================
  // 1. PUBLIC ROUTES (Strictly sanitized — ZERO private agreements or leads)
  // =========================================================================
  app.get('/api/public/site', (_req, res) => {
    const db = loadDatabase();
    res.json(buildPublicSitePayload(db.site));
  });

  app.post('/api/public/inquiries', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const fullName = String(body.fullName || '').trim();
    const companyName = String(body.companyName || '').trim();
    const country = String(body.country || '').trim();
    const city = String(body.city || '').trim();
    const email = String(body.email || '').trim();
    const whatsapp = String(body.whatsapp || '').trim();
    const businessType = String(body.businessType || '').trim();
    const productInterest = String(body.productInterest || '').trim();
    const estimatedOrder = String(body.estimatedOrder || '').trim();
    const partnershipType = String(body.partnershipType || '').trim();
    const message = String(body.message || '').trim().slice(0, 3000);
    const language: 'id' | 'ar' = body.language === 'ar' ? 'ar' : 'id';

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    const digits = whatsapp.replace(/[^\d]/g, '');

    if (
      fullName.length < 2 ||
      companyName.length < 2 ||
      country.length < 2 ||
      city.length < 2 ||
      !emailValid ||
      digits.length < 8 ||
      digits.length > 16 ||
      !businessType ||
      !productInterest ||
      !estimatedOrder ||
      !partnershipType
    ) {
      res.status(400).json({ error: 'Data formulir kerja sama belum lengkap atau format tidak valid.' });
      return;
    }

    const db = loadDatabase();
    const inquiry = {
      id: createId('inq'),
      fullName: fullName.slice(0, 120),
      companyName: companyName.slice(0, 160),
      country: country.slice(0, 80),
      city: city.slice(0, 80),
      email: email.slice(0, 160),
      whatsapp: whatsapp.slice(0, 32),
      businessType: businessType.slice(0, 80),
      productInterest: productInterest.slice(0, 200),
      estimatedOrder: estimatedOrder.slice(0, 160),
      partnershipType: partnershipType.slice(0, 120),
      message,
      language,
      status: 'new' as InquiryStatus,
      internalNotes: '',
      createdAt: new Date().toISOString(),
    };

    db.site.inquiries = [inquiry, ...db.site.inquiries];
    logActivity(
      db,
      inquiry.companyName,
      'Calon Mitra Bisnis',
      `Permintaan kerja sama baru dari ${inquiry.companyName} (${inquiry.city}, ${inquiry.country})`,
      `طلب شراكة جديد من ${inquiry.companyName} (${inquiry.city}، ${inquiry.country})`
    );
    saveDatabase(db);

    if (db.site.settings.appsScript?.enabled && db.site.settings.appsScript?.webAppUrl) {
      const urlCheck = validateAppsScriptWebAppUrl(db.site.settings.appsScript.webAppUrl);
      if (urlCheck.ok && urlCheck.normalizedUrl) {
        void fetch(urlCheck.normalizedUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'submit_inquiry', inquiry }),
          redirect: 'follow',
          signal: AbortSignal.timeout(8000),
        }).catch(() => {
          // Non-blocking sync to Google Sheets; local server database remains primary
        });
      }
    }

    res.status(201).json({ ok: true, id: inquiry.id });
  });

  // =========================================================================
  // 2. AUTHENTICATION ROUTES (First-Run Claim + Scrypt Login + Bearer Session)
  // =========================================================================
  app.get('/api/auth/status', (_req, res) => {
    const db = loadDatabase();
    const envConfigured = hasEnvAdminPasscode();
    const needsSetup = !envConfigured && db.authAccounts.length === 0;
    res.json({
      needsSetup,
      envPasscodeConfigured: envConfigured,
      storageMode: 'server_persistent',
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const db = loadDatabase();
    if (hasEnvAdminPasscode() || db.authAccounts.length > 0) {
      res.status(409).json({ error: 'Akun Super Admin sudah diklaim. Silakan gunakan formulir login.' });
      return;
    }

    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rawUsername = String(req.body?.username || '').trim();
    const username = normalizeUsername(rawUsername || email.split('@')[0] || 'admin');
    const password = String(req.body?.password || '');

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || password.length < 8 || username.length < 3) {
      res.status(400).json({
        error: 'Masukkan nama, Admin ID (minimal 3 karakter), email valid, dan kata sandi minimal 8 karakter untuk klaim Super Admin pertama.',
      });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    const account = {
      id: createId('usr'),
      username,
      name: name.slice(0, 100),
      email: email.slice(0, 150),
      role: 'super_admin' as AdminRole,
      status: 'active' as const,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: now,
      lastActive: now.slice(0, 10),
    };

    db.authAccounts.push(account);
    logActivity(
      db,
      account.name,
      'Autentikasi Admin',
      `Klaim awal akun Super Admin (${account.username} · ${account.email})`,
      `تفعيل حساب المشرف العام الأول (${account.username} · ${account.email})`
    );
    saveDatabase(db);

    const token = signSessionToken({
      sub: account.id,
      username: account.username,
      email: account.email,
      name: account.name,
      role: account.role,
    });

    res.status(201).json({
      token,
      user: {
        id: account.id,
        username: account.username,
        name: account.name,
        email: account.email,
        role: account.role,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      res.status(400).json({ error: 'Admin ID / Email dan kata sandi wajib diisi.' });
      return;
    }

    const db = loadDatabase();
    const account = findAccountByIdentifier(db.authAccounts, identifier);

    // Server-side ADMIN_PASSCODE override for Super Admin
    if (verifyServerPasscode(password)) {
      const resolvedName = account?.name || 'Super Admin BUKHUR MALANG';
      const resolvedId = account?.id || 'env-super-admin';
      const resolvedEmail = account?.email || identifier;
      const resolvedUsername = account?.username || normalizeUsername(identifier);
      const token = signSessionToken({
        sub: resolvedId,
        username: resolvedUsername,
        email: resolvedEmail,
        name: resolvedName,
        role: 'super_admin',
      });
      logActivity(
        db,
        resolvedName,
        'Autentikasi Admin',
        `Login Super Admin (${resolvedUsername || resolvedEmail})`,
        `تسجيل دخول المشرف العام (${resolvedUsername || resolvedEmail})`
      );
      saveDatabase(db);
      res.json({
        token,
        user: { id: resolvedId, username: resolvedUsername, name: resolvedName, email: resolvedEmail, role: 'super_admin' },
      });
      return;
    }

    if (!account || account.status !== 'active' || !verifyPassword(password, account.passwordHash, account.passwordSalt)) {
      res.status(401).json({ error: 'Admin ID / Email atau kata sandi tidak valid, atau akun nonaktif.' });
      return;
    }

    account.lastActive = new Date().toISOString().slice(0, 10);
    logActivity(
      db,
      account.name,
      'Autentikasi Admin',
      `Login Dashboard Admin sebagai ${account.role} (${account.username || account.email})`,
      `تسجيل دخول لوحة التحكم بصلاحية ${account.role} (${account.username || account.email})`
    );
    saveDatabase(db);

    const token = signSessionToken({
      sub: account.id,
      username: account.username,
      email: account.email,
      name: account.name,
      role: account.role,
    });

    res.json({
      token,
      user: {
        id: account.id,
        username: account.username,
        name: account.name,
        email: account.email,
        role: account.role,
      },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: {
        id: req.adminUser!.sub,
        username: req.adminUser!.username,
        name: req.adminUser!.name,
        email: req.adminUser!.email,
        role: req.adminUser!.role,
      },
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    revokeSessionToken(extractBearerToken(req));
    res.json({ ok: true });
  });

  // =========================================================================
  // 3. PROTECTED ADMIN ROUTES (Strictly Authenticated + RBAC Enforced)
  // =========================================================================
  app.get('/api/admin/state', requireAuth, (_req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    res.json(db.site);
  });

  // Profile & Hero & Production & Contact
  app.put('/api/admin/company-profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    db.site.companyProfile = { ...db.site.companyProfile, ...req.body };
    logActivity(
      db,
      req.adminUser!.name,
      'Profil Perusahaan',
      'Memperbarui Profil Perusahaan (Indonesia & Arab)',
      'تحديث ملف الشركة (الإندونيسية والعربية)'
    );
    saveDatabase(db);
    res.json(db.site.companyProfile);
  });

  app.put('/api/admin/hero', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    db.site.hero = { ...db.site.hero, ...req.body };
    logActivity(
      db,
      req.adminUser!.name,
      'Konten Website',
      'Memperbarui konten Hero Section (ID & AR)',
      'تحديث محتوى القسم الرئيسي (الإندونيسية والعربية)'
    );
    saveDatabase(db);
    res.json(db.site.hero);
  });

  app.put('/api/admin/production', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!Array.isArray(req.body?.stages)) {
      res.status(400).json({ error: 'Format tahapan produksi tidak valid.' });
      return;
    }
    const db = loadDatabase();
    db.site.productionStages = req.body.stages;
    logActivity(
      db,
      req.adminUser!.name,
      'Produksi',
      'Memperbarui tahapan proses produksi',
      'تحديث مراحل عملية الإنتاج'
    );
    saveDatabase(db);
    res.json(db.site.productionStages);
  });

  app.put('/api/admin/contact', requireAuth, requireRoles('super_admin', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    db.site.contact = { ...db.site.contact, ...req.body };
    logActivity(
      db,
      req.adminUser!.name,
      'Kontak Resmi',
      'Memperbarui Kontak Resmi perusahaan',
      'تحديث بيانات التواصل الرسمي للشركة'
    );
    saveDatabase(db);
    res.json(db.site.contact);
  });

  // Products CRUD + Publish
  app.post('/api/admin/products', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<Product>;
    if (!body.nameId?.trim() || !body.code?.trim()) {
      res.status(400).json({ error: 'Nama produk dan kode produk wajib diisi.' });
      return;
    }
    // Editors create drafts unless Admin/Super Admin
    const canPublish = req.adminUser!.role === 'super_admin' || req.adminUser!.role === 'admin';
    const created: Product = {
      id: createId('prod'),
      code: body.code.trim(),
      nameId: body.nameId.trim(),
      nameAr: (body.nameAr || body.nameId).trim(),
      category: body.category || 'bukhur_kalimantan',
      imageUrl: body.imageUrl || INITIAL_SITE_STATE.products[0].imageUrl,
      description: body.description || { id: '-', ar: '-' },
      specifications: body.specifications || { id: '-', ar: '-' },
      origin: body.origin || { id: 'Kalimantan, Indonesia', ar: 'كاليمانتان، إندونيسيا' },
      aromaProfile: body.aromaProfile || { id: '-', ar: '-' },
      packagingSize: body.packagingSize || { id: '-', ar: '-' },
      moq: body.moq || { id: '-', ar: '-' },
      published: canPublish ? Boolean(body.published) : false,
      isDemo: Boolean(body.isDemo),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const db = loadDatabase();
    db.site.products = [created, ...db.site.products];
    logActivity(
      db,
      req.adminUser!.name,
      'Produk',
      `Menambahkan produk "${created.nameId}" (${created.code})`,
      `إضافة المنتج "${created.nameAr}" (${created.code})`
    );
    saveDatabase(db);
    res.status(201).json(created);
  });

  app.put('/api/admin/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.site.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    const existing = db.site.products[idx];
    const canPublish = req.adminUser!.role === 'super_admin' || req.adminUser!.role === 'admin';
    const nextPublished =
      typeof req.body.published === 'boolean' && req.body.published !== existing.published
        ? canPublish
          ? req.body.published
          : existing.published
        : existing.published;

    const updated: Product = {
      ...existing,
      ...req.body,
      id: existing.id,
      published: nextPublished,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    db.site.products[idx] = updated;
    logActivity(
      db,
      req.adminUser!.name,
      'Produk',
      `Memperbarui produk "${updated.nameId}" (${updated.published ? 'Publik' : 'Draf'})`,
      `تحديث المنتج "${updated.nameAr}" (${updated.published ? 'منشور' : 'مسودة'})`
    );
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/admin/products/:id', requireAuth, requireRoles('super_admin', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const target = db.site.products.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    db.site.products = db.site.products.filter((p) => p.id !== req.params.id);
    logActivity(
      db,
      req.adminUser!.name,
      'Produk',
      `Menghapus produk "${target.nameId}"`,
      `حذف المنتج "${target.nameAr}"`
    );
    saveDatabase(db);
    res.json({ ok: true });
  });

  // Media Uploads (Real file storage: Upload, Replace, Delete)
  app.post('/api/admin/media/upload', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const fileName = String(req.body?.fileName || 'upload');
      const mimeType = String(req.body?.mimeType || '');
      const base64Data = String(req.body?.base64Data || '');
      const saved = savePublicUpload(fileName, mimeType, base64Data);

      const asset = {
        id: createId('med'),
        name: fileName.slice(0, 120),
        type: saved.type,
        mimeType,
        sizeBytes: saved.sizeBytes,
        url: saved.url,
        source: 'uploaded_server' as const,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      const db = loadDatabase();
      db.site.mediaLibrary = [asset, ...db.site.mediaLibrary];
      logActivity(
        db,
        req.adminUser!.name,
        'Media Library',
        `Mengunggah berkas media "${asset.name}" (${asset.type})`,
        `رفع ملف وسائط "${asset.name}" (${asset.type})`
      );
      saveDatabase(db);
      res.status(201).json(asset);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengunggah berkas.' });
    }
  });

  app.put('/api/admin/media/:id/replace', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const db = loadDatabase();
      const idx = db.site.mediaLibrary.findIndex((m) => m.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Aset media tidak ditemukan.' });
        return;
      }
      const existing = db.site.mediaLibrary[idx];
      const fileName = String(req.body?.fileName || existing.name);
      const mimeType = String(req.body?.mimeType || '');
      const base64Data = String(req.body?.base64Data || '');
      const saved = savePublicUpload(fileName, mimeType, base64Data);

      const oldUrl = existing.url;
      const updated = {
        ...existing,
        name: fileName.slice(0, 120),
        type: saved.type,
        mimeType,
        sizeBytes: saved.sizeBytes,
        url: saved.url,
        source: 'uploaded_server' as const,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.site.mediaLibrary[idx] = updated;

      // Propagate replaced URL to gallery/products referencing oldUrl
      db.site.gallery = db.site.gallery.map((g) => (g.url === oldUrl ? { ...g, url: updated.url } : g));
      db.site.products = db.site.products.map((p) => (p.imageUrl === oldUrl ? { ...p, imageUrl: updated.url } : p));
      deletePublicUploadByUrl(oldUrl);

      logActivity(
        db,
        req.adminUser!.name,
        'Media Library',
        `Mengganti berkas media "${updated.name}"`,
        `استبدال ملف الوسائط "${updated.name}"`
      );
      saveDatabase(db);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengganti berkas.' });
    }
  });

  app.delete('/api/admin/media/:id', requireAuth, requireRoles('super_admin', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const target = db.site.mediaLibrary.find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Aset media tidak ditemukan.' });
      return;
    }
    deletePublicUploadByUrl(target.url);
    db.site.mediaLibrary = db.site.mediaLibrary.filter((m) => m.id !== req.params.id);
    logActivity(
      db,
      req.adminUser!.name,
      'Media Library',
      `Menghapus berkas media "${target.name}"`,
      `حذف ملف الوسائط "${target.name}"`
    );
    saveDatabase(db);
    res.json({ ok: true });
  });

  // Gallery CRUD
  app.post('/api/admin/gallery', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<GalleryItem>;
    if (!body.title?.id?.trim()) {
      res.status(400).json({ error: 'Judul galeri wajib diisi.' });
      return;
    }
    const created: GalleryItem = {
      id: createId('gal'),
      category: body.category || 'product_photo',
      mediaType: body.mediaType === 'video' ? 'video' : 'image',
      title: { id: body.title.id.trim(), ar: (body.title.ar || body.title.id).trim() },
      caption: body.caption || { id: '', ar: '' },
      url: String(body.url || ''),
      posterUrl: body.posterUrl ? String(body.posterUrl) : undefined,
      isDemo: Boolean(body.isDemo),
    };
    const db = loadDatabase();
    db.site.gallery = [created, ...db.site.gallery];
    logActivity(
      db,
      req.adminUser!.name,
      'Galeri',
      `Menambahkan item galeri "${created.title.id}"`,
      `إضافة عنصر معرض "${created.title.ar}"`
    );
    saveDatabase(db);
    res.status(201).json(created);
  });

  app.put('/api/admin/gallery/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.site.gallery.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Item galeri tidak ditemukan.' });
      return;
    }
    db.site.gallery[idx] = { ...db.site.gallery[idx], ...req.body, id: db.site.gallery[idx].id };
    logActivity(
      db,
      req.adminUser!.name,
      'Galeri',
      `Memperbarui item galeri "${db.site.gallery[idx].title.id}"`,
      `تحديث عنصر المعرض "${db.site.gallery[idx].title.ar}"`
    );
    saveDatabase(db);
    res.json(db.site.gallery[idx]);
  });

  app.delete('/api/admin/gallery/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const target = db.site.gallery.find((g) => g.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Item galeri tidak ditemukan.' });
      return;
    }
    db.site.gallery = db.site.gallery.filter((g) => g.id !== req.params.id);
    logActivity(
      db,
      req.adminUser!.name,
      'Galeri',
      `Menghapus item galeri "${target.title.id}"`,
      `حذف عنصر المعرض "${target.title.ar}"`
    );
    saveDatabase(db);
    res.json({ ok: true });
  });

  // Legality Documents Management
  app.put('/api/admin/legality/:id', requireAuth, requireRoles('super_admin', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.site.legalityDocuments.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Dokumen legalitas tidak ditemukan.' });
      return;
    }
    const patch = req.body as Partial<LegalityDocument>;
    db.site.legalityDocuments[idx] = {
      ...db.site.legalityDocuments[idx],
      ...patch,
      id: db.site.legalityDocuments[idx].id,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    logActivity(
      db,
      req.adminUser!.name,
      'Legalitas & Dokumen',
      `Memperbarui dokumen legalitas "${db.site.legalityDocuments[idx].title.id}"`,
      `تحديث الوثيقة القانونية "${db.site.legalityDocuments[idx].title.ar}"`
    );
    saveDatabase(db);
    res.json(db.site.legalityDocuments[idx]);
  });

  // Partner Leads Management
  app.put('/api/admin/inquiries/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.site.inquiries.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Data calon mitra tidak ditemukan.' });
      return;
    }
    const status = String(req.body?.status || db.site.inquiries[idx].status) as InquiryStatus;
    const internalNotes = String(req.body?.internalNotes ?? db.site.inquiries[idx].internalNotes);
    db.site.inquiries[idx] = { ...db.site.inquiries[idx], status, internalNotes };
    logActivity(
      db,
      req.adminUser!.name,
      'Calon Mitra Bisnis',
      `Memperbarui status mitra "${db.site.inquiries[idx].companyName}" menjadi ${status}`,
      `تحديث حالة الشريك "${db.site.inquiries[idx].companyName}" إلى ${status}`
    );
    saveDatabase(db);
    res.json(db.site.inquiries[idx]);
  });

  app.delete('/api/admin/inquiries/:id', requireAuth, requireRoles('super_admin', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const target = db.site.inquiries.find((i) => i.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Data calon mitra tidak ditemukan.' });
      return;
    }
    db.site.inquiries = db.site.inquiries.filter((i) => i.id !== req.params.id);
    logActivity(
      db,
      req.adminUser!.name,
      'Calon Mitra Bisnis',
      `Menghapus data calon mitra "${target.companyName}"`,
      `حذف سجل الشريك المحتمل "${target.companyName}"`
    );
    saveDatabase(db);
    res.json({ ok: true });
  });

  // =========================================================================
  // 4. SISTEM MANAJEMEN PERJANJIAN KERJA SAMA (Strictly Private & Versioned)
  // =========================================================================
  app.get('/api/admin/agreements', requireAuth, (_req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    res.json(db.site.agreements);
  });

  app.post('/api/admin/agreements', requireAuth, (req: AuthenticatedRequest, res) => {
    const payload = req.body as Partial<CommercialAgreement>;
    if (!payload.title?.trim()) {
      res.status(400).json({ error: 'Judul perjanjian wajib diisi.' });
      return;
    }

    const now = new Date().toISOString();
    const actor = req.adminUser!;
    const initialStatus: AgreementStatus =
      payload.status && VALID_STATUSES.includes(payload.status) ? payload.status : 'draft';

    // Editors cannot directly set internally_approved / signed / archived
    const safeStatus: AgreementStatus =
      actor.role === 'editor' && ['internally_approved', 'signed', 'archived'].includes(initialStatus)
        ? 'draft'
        : initialStatus;

    const created: CommercialAgreement = {
      id: createId('agr'),
      classification: 'b2b_commercial',
      isPrivate: true,
      languageMode: payload.languageMode || 'bilingual',
      showLogo: payload.showLogo !== false,
      status: safeStatus,
      version: 1,
      title: payload.title.trim(),
      titleAr: String(payload.titleAr || '').trim(),
      agreementNumber: String(payload.agreementNumber || '').trim(),
      agreementDate: String(payload.agreementDate || now.slice(0, 10)),
      firstPartyName: String(payload.firstPartyName || 'BUKHUR MALANG').trim(),
      firstPartyIdentity: String(payload.firstPartyIdentity || '').trim(),
      firstPartyAddress: String(payload.firstPartyAddress || '').trim(),
      secondPartyName: String(payload.secondPartyName || '').trim(),
      secondPartyIdentity: String(payload.secondPartyIdentity || '').trim(),
      secondPartyAddress: String(payload.secondPartyAddress || '').trim(),
      country: String(payload.country || 'Arab Saudi').trim(),
      partnershipType: String(payload.partnershipType || '').trim(),
      productDescription: String(payload.productDescription || '').trim(),
      orderQuantity: String(payload.orderQuantity || '').trim(),
      unitPrice: String(payload.unitPrice || '').trim(),
      totalPrice: String(payload.totalPrice || '').trim(),
      currency: payload.currency === 'USD' || payload.currency === 'IDR' ? payload.currency : 'SAR',
      paymentTerms: String(payload.paymentTerms || '').trim(),
      shippingTerms: String(payload.shippingTerms || '').trim(),
      shippingLocation: String(payload.shippingLocation || '').trim(),
      shippingSchedule: String(payload.shippingSchedule || '').trim(),
      qualityTerms: String(payload.qualityTerms || '').trim(),
      packagingTerms: String(payload.packagingTerms || '').trim(),
      firstPartyRightsObligations: String(payload.firstPartyRightsObligations || '').trim(),
      secondPartyRightsObligations: String(payload.secondPartyRightsObligations || '').trim(),
      confidentiality: String(payload.confidentiality || '').trim(),
      forceMajeure: String(payload.forceMajeure || '').trim(),
      disputeResolution: String(payload.disputeResolution || '').trim(),
      governingLaw: String(payload.governingLaw || '').trim(),
      validityPeriod: String(payload.validityPeriod || '').trim(),
      additionalTerms: String(payload.additionalTerms || '').trim(),
      signatureFirstPartyName: String(payload.signatureFirstPartyName || '').trim(),
      signatureFirstPartyTitle: String(payload.signatureFirstPartyTitle || '').trim(),
      signatureSecondPartyName: String(payload.signatureSecondPartyName || '').trim(),
      signatureSecondPartyTitle: String(payload.signatureSecondPartyTitle || '').trim(),
      signaturePlaceDate: String(payload.signaturePlaceDate || '').trim(),
      blocks: Array.isArray(payload.blocks) ? payload.blocks : [],
      humanLegalReviewed: Boolean(payload.humanLegalReviewed),
      signedDocument: null,
      revisions: [
        {
          id: createId('rev'),
          version: 1,
          changedBy: `${actor.name} (${actor.role})`,
          changedByEmail: actor.email,
          changedAt: now,
          changedSections: ['Pembuatan Perjanjian Baru'],
          statusAtRevision: safeStatus,
        },
      ],
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
    };

    const db = loadDatabase();
    db.site.agreements = [created, ...db.site.agreements];
    logActivity(
      db,
      actor.name,
      'Perjanjian Kerja Sama',
      `Membuat perjanjian baru "${created.title}" (${created.agreementNumber || 'Tanpa Nomor'})`,
      `إنشاء اتفاقية جديدة "${created.titleAr || created.title}"`
    );
    saveDatabase(db);
    res.status(201).json(created);
  });

  app.put('/api/admin/agreements/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.site.agreements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Perjanjian tidak ditemukan.' });
      return;
    }

    const existing = db.site.agreements[idx];
    const actor = req.adminUser!;
    const patch = req.body as Partial<CommercialAgreement>;

    // RBAC check for status transitions that require Admin/Super Admin
    if (
      patch.status &&
      patch.status !== existing.status &&
      ['internally_approved', 'signed', 'completed', 'cancelled', 'archived'].includes(patch.status) &&
      actor.role === 'editor'
    ) {
      res.status(403).json({
        error: 'Editor tidak dapat menyetujui internal, menandai ditandatangani, atau mengarsipkan perjanjian.',
      });
      return;
    }

    // Legal safeguard: Cannot mark "signed" without an uploaded signed final document
    if (patch.status === 'signed' && !existing.signedDocument) {
      res.status(400).json({
        error:
          'Status "Ditandatangani" memerlukan unggahan dokumen final yang sudah ditandatangani kedua belah pihak. Persetujuan internal tidak menjadikan draf sah secara hukum.',
      });
      return;
    }

    const changedSections = diffAgreementSections(existing, patch);
    const nextVersion = existing.version + 1;
    const now = new Date().toISOString();

    const updated: CommercialAgreement = {
      ...existing,
      ...patch,
      id: existing.id,
      classification: 'b2b_commercial',
      isPrivate: true,
      signedDocument: existing.signedDocument, // only modified via dedicated upload endpoint
      version: nextVersion,
      updatedAt: now,
      revisions: [
        {
          id: createId('rev'),
          version: nextVersion,
          changedBy: `${actor.name} (${actor.role})`,
          changedByEmail: actor.email,
          changedAt: now,
          changedSections,
          statusAtRevision: (patch.status && VALID_STATUSES.includes(patch.status) ? patch.status : existing.status),
        },
        ...existing.revisions,
      ].slice(0, 100),
    };

    db.site.agreements[idx] = updated;
    logActivity(
      db,
      actor.name,
      'Perjanjian Kerja Sama',
      `Memperbarui "${updated.title}" (v${updated.version}: ${changedSections.join(', ')})`,
      `تحديث الاتفاقية "${updated.titleAr || updated.title}" (النسخة ${updated.version})`
    );
    saveDatabase(db);
    res.json(updated);
  });

  // Upload Signed Final Document (Private Storage Only)
  app.post(
    '/api/admin/agreements/:id/signed-document',
    requireAuth,
    requireRoles('super_admin', 'admin'),
    (req: AuthenticatedRequest, res) => {
      try {
        const db = loadDatabase();
        const idx = db.site.agreements.findIndex((a) => a.id === req.params.id);
        if (idx === -1) {
          res.status(404).json({ error: 'Perjanjian tidak ditemukan.' });
          return;
        }
        const existing = db.site.agreements[idx];
        const fileName = String(req.body?.fileName || 'perjanjian-final.pdf');
        const mimeType = String(req.body?.mimeType || '');
        const base64Data = String(req.body?.base64Data || '');
        const signedDateNote = String(req.body?.signedDateNote || new Date().toISOString().slice(0, 10)).slice(0, 80);

        const saved = savePrivateSignedDocument(fileName, mimeType, base64Data);
        if (existing.signedDocument?.fileId) {
          deletePrivateSignedDocument(existing.signedDocument.fileId);
        }

        const now = new Date().toISOString();
        const actor = req.adminUser!;
        const nextVersion = existing.version + 1;
        const updated: CommercialAgreement = {
          ...existing,
          status: 'signed',
          version: nextVersion,
          updatedAt: now,
          signedDocument: {
            fileId: saved.fileId,
            fileName: saved.fileName,
            mimeType: saved.mimeType,
            sizeBytes: saved.sizeBytes,
            uploadedBy: actor.name,
            uploadedAt: now,
            signedDateNote,
          },
          revisions: [
            {
              id: createId('rev'),
              version: nextVersion,
              changedBy: `${actor.name} (${actor.role})`,
              changedByEmail: actor.email,
              changedAt: now,
              changedSections: [`Unggah Dokumen Final Bertanda Tangan (${saved.fileName})`],
              statusAtRevision: 'signed',
            },
            ...existing.revisions,
          ],
        };

        db.site.agreements[idx] = updated;
        logActivity(
          db,
          actor.name,
          'Perjanjian Kerja Sama',
          `Mengunggah dokumen final bertanda tangan untuk "${updated.title}"`,
          `رفع النسخة النهائية الموقّعة للاتفاقية "${updated.titleAr || updated.title}"`
        );
        saveDatabase(db);
        res.json(updated);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengunggah dokumen bertanda tangan.' });
      }
    }
  );

  // Authenticated Private Signed Document Download (NEVER publicly accessible)
  app.get('/api/admin/agreements/:id/signed-document', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const agr = db.site.agreements.find((a) => a.id === req.params.id);
    if (!agr || !agr.signedDocument) {
      res.status(404).json({ error: 'Dokumen final bertanda tangan tidak ditemukan.' });
      return;
    }
    const target = resolveConfinedFile(PRIVATE_UPLOADS_DIR, agr.signedDocument.fileId);
    if (!target || !fs.existsSync(target)) {
      res.status(404).json({ error: 'Berkas dokumen tidak tersedia di penyimpanan server.' });
      return;
    }
    res.setHeader('Content-Type', agr.signedDocument.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${agr.signedDocument.fileName.replace(/"/g, '')}"`);
    fs.createReadStream(target).pipe(res);
  });

  app.delete('/api/admin/agreements/:id', requireAuth, requireRoles('super_admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const target = db.site.agreements.find((a) => a.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Perjanjian tidak ditemukan.' });
      return;
    }
    if (target.signedDocument?.fileId) {
      deletePrivateSignedDocument(target.signedDocument.fileId);
    }
    db.site.agreements = db.site.agreements.filter((a) => a.id !== req.params.id);
    logActivity(
      db,
      req.adminUser!.name,
      'Perjanjian Kerja Sama',
      `Menghapus perjanjian "${target.title}"`,
      `حذف الاتفاقية "${target.titleAr || target.title}"`
    );
    saveDatabase(db);
    res.json({ ok: true });
  });

  // =========================================================================
  // 5. SETTINGS & RBAC USER MANAGEMENT (Super Admin Only)
  // =========================================================================
  app.put('/api/admin/settings', requireAuth, requireRoles('super_admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const { appsScriptSecret, ...incomingSettings } = (req.body || {}) as Record<string, unknown>;

    const nextAppsScriptUrl =
      typeof (incomingSettings.appsScript as { webAppUrl?: unknown } | undefined)?.webAppUrl === 'string'
        ? String((incomingSettings.appsScript as { webAppUrl: string }).webAppUrl).trim()
        : db.site.settings.appsScript?.webAppUrl || '';

    if (nextAppsScriptUrl) {
      const check = validateAppsScriptWebAppUrl(nextAppsScriptUrl);
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }
    }

    if (typeof appsScriptSecret === 'string' && appsScriptSecret.trim().length > 0) {
      db.appsScriptSecret = appsScriptSecret.trim();
    }

    db.site.settings = {
      ...db.site.settings,
      ...(incomingSettings as Partial<typeof db.site.settings>),
      storageMode: 'server_persistent',
      appsScript: {
        enabled: Boolean((incomingSettings.appsScript as { enabled?: unknown } | undefined)?.enabled ?? db.site.settings.appsScript?.enabled),
        webAppUrl: nextAppsScriptUrl,
        hasSecret: Boolean(db.appsScriptSecret),
        lastSyncedAt: db.site.settings.appsScript?.lastSyncedAt || '',
        lastSyncStatus: db.site.settings.appsScript?.lastSyncStatus || '',
      },
    };
    logActivity(
      db,
      req.adminUser!.name,
      'Pengaturan Website',
      'Memperbarui pengaturan website & konfigurasi Google Apps Script',
      'تحديث إعدادات الموقع وإعدادات قاعدة بيانات Google Apps Script'
    );
    saveDatabase(db);
    res.json(db.site.settings);
  });

  // Google Apps Script Database Sync Proxy (Super Admin Only + Strict SSRF Allowlist)
  app.post('/api/admin/apps-script/test', requireAuth, requireRoles('super_admin'), async (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const candidateUrl = String(req.body?.webAppUrl || db.site.settings.appsScript?.webAppUrl || '').trim();
    const candidateSecret = String(req.body?.apiSecret || db.appsScriptSecret || '').trim();
    const urlCheck = validateAppsScriptWebAppUrl(candidateUrl);
    if (!urlCheck.ok || !urlCheck.normalizedUrl) {
      res.status(400).json({ error: urlCheck.error || 'URL Apps Script tidak valid.' });
      return;
    }

    try {
      const pingResp = await fetch(`${urlCheck.normalizedUrl}?action=ping`, { redirect: 'follow' });
      const pingJson = parseAppsScriptResponseText<{ ok?: boolean; service?: string; error?: string }>(
        await pingResp.text(),
        pingResp.status
      );
      if (!pingResp.ok || !pingJson.ok) {
        res.status(502).json({ error: pingJson.error || 'Endpoint Apps Script tidak merespons ping.' });
        return;
      }

      if (!candidateSecret) {
        res.json({
          ok: true,
          message: 'Koneksi ping Web App berhasil! Masukkan API_SECRET dari setup.gs untuk menguji autentikasi tulis.',
          service: pingJson.service,
        });
        return;
      }

      const verifyResp = await fetch(urlCheck.normalizedUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'verify_secret', secret: candidateSecret }),
        redirect: 'follow',
      });
      const verifyJson = parseAppsScriptResponseText<{
        ok?: boolean;
        spreadsheetName?: string;
        spreadsheetUrl?: string;
        counts?: Record<string, number>;
        error?: string;
      }>(await verifyResp.text(), verifyResp.status);
      if (!verifyResp.ok || !verifyJson.ok) {
        res.status(401).json({ error: verifyJson.error || 'API_SECRET ditolak oleh Google Apps Script.' });
        return;
      }

      res.json({
        ok: true,
        message: `Terhubung ke "${verifyJson.spreadsheetName || 'Google Sheets BUKHUR MALANG'}"`,
        spreadsheetUrl: verifyJson.spreadsheetUrl,
        counts: verifyJson.counts,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? `Gagal menghubungi Google Apps Script: ${err.message}` : 'Gagal menghubungi Google Apps Script.',
      });
    }
  });

  app.post('/api/admin/apps-script/push', requireAuth, requireRoles('super_admin'), async (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const explicitSecret = typeof req.body?.apiSecret === 'string' ? req.body.apiSecret.trim() : '';
    const candidateUrl = String(req.body?.webAppUrl || db.site.settings.appsScript?.webAppUrl || '').trim();
    const candidateSecret = explicitSecret || String(db.appsScriptSecret || '').trim();
    const urlCheck = validateAppsScriptWebAppUrl(candidateUrl);
    if (!urlCheck.ok || !urlCheck.normalizedUrl) {
      res.status(400).json({ error: urlCheck.error || 'URL Apps Script tidak valid.' });
      return;
    }
    if (!candidateSecret) {
      res.status(400).json({ error: 'API_SECRET Apps Script wajib diisi terlebih dahulu.' });
      return;
    }

    try {
      const resp = await fetch(urlCheck.normalizedUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'push_state',
          secret: candidateSecret,
          state: db.site,
        }),
        redirect: 'follow',
      });
      const json = parseAppsScriptResponseText<{
        ok?: boolean;
        syncedAt?: string;
        spreadsheetUrl?: string;
        error?: string;
        summary?: Record<string, number>;
      }>(await resp.text(), resp.status);
      if (!resp.ok || !json.ok) {
        res.status(502).json({ error: json.error || 'Push sinkronisasi ke Apps Script gagal.' });
        return;
      }

      if (explicitSecret) {
        db.appsScriptSecret = explicitSecret;
      }
      db.site.settings.appsScript = {
        enabled: true,
        webAppUrl: urlCheck.normalizedUrl,
        hasSecret: Boolean(db.appsScriptSecret),
        lastSyncedAt: json.syncedAt || new Date().toISOString(),
        lastSyncStatus: 'Push ke Google Sheets berhasil',
      };
      logActivity(
        db,
        req.adminUser!.name,
        'Google Apps Script',
        'Sinkronisasi Push database ke Google Sheets berhasil',
        'تمت مزامنة دفع قاعدة البيانات إلى Google Sheets بنجاح'
      );
      saveDatabase(db);
      res.json({
        ok: true,
        syncedAt: db.site.settings.appsScript.lastSyncedAt,
        spreadsheetUrl: json.spreadsheetUrl,
        summary: json.summary,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? `Push gagal: ${err.message}` : 'Push ke Google Apps Script gagal.',
      });
    }
  });

  app.post('/api/admin/apps-script/pull', requireAuth, requireRoles('super_admin'), async (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const explicitSecret = typeof req.body?.apiSecret === 'string' ? req.body.apiSecret.trim() : '';
    const candidateUrl = String(req.body?.webAppUrl || db.site.settings.appsScript?.webAppUrl || '').trim();
    const candidateSecret = explicitSecret || String(db.appsScriptSecret || '').trim();
    const urlCheck = validateAppsScriptWebAppUrl(candidateUrl);
    if (!urlCheck.ok || !urlCheck.normalizedUrl) {
      res.status(400).json({ error: urlCheck.error || 'URL Apps Script tidak valid.' });
      return;
    }
    if (!candidateSecret) {
      res.status(400).json({ error: 'API_SECRET Apps Script wajib diisi terlebih dahulu.' });
      return;
    }

    try {
      const resp = await fetch(urlCheck.normalizedUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'pull_state', secret: candidateSecret }),
        redirect: 'follow',
      });
      const json = parseAppsScriptResponseText<{
        ok?: boolean;
        pulledAt?: string;
        state?: Partial<typeof db.site>;
        error?: string;
      }>(await resp.text(), resp.status);
      if (!resp.ok || !json.ok || !json.state) {
        res.status(502).json({ error: json.error || 'Pull data dari Apps Script gagal.' });
        return;
      }

      const pulled = json.state;
      if (pulled.hero) db.site.hero = { ...db.site.hero, ...pulled.hero };
      if (pulled.companyProfile) db.site.companyProfile = { ...db.site.companyProfile, ...pulled.companyProfile };
      if (Array.isArray(pulled.products) && pulled.products.length > 0) db.site.products = pulled.products;
      if (Array.isArray(pulled.productionStages) && pulled.productionStages.length > 0) db.site.productionStages = pulled.productionStages;
      if (Array.isArray(pulled.legalityDocuments) && pulled.legalityDocuments.length > 0) db.site.legalityDocuments = pulled.legalityDocuments;
      if (Array.isArray(pulled.gallery) && pulled.gallery.length > 0) db.site.gallery = pulled.gallery;
      if (Array.isArray(pulled.mediaLibrary) && pulled.mediaLibrary.length > 0) db.site.mediaLibrary = pulled.mediaLibrary;
      if (Array.isArray(pulled.inquiries)) db.site.inquiries = pulled.inquiries;
      if (Array.isArray(pulled.agreements)) db.site.agreements = pulled.agreements;
      if (pulled.contact) db.site.contact = { ...db.site.contact, ...pulled.contact };

      if (explicitSecret) {
        db.appsScriptSecret = explicitSecret;
      }
      db.site.settings.appsScript = {
        enabled: true,
        webAppUrl: urlCheck.normalizedUrl,
        hasSecret: Boolean(db.appsScriptSecret),
        lastSyncedAt: json.pulledAt || new Date().toISOString(),
        lastSyncStatus: 'Pull dari Google Sheets berhasil',
      };
      logActivity(
        db,
        req.adminUser!.name,
        'Google Apps Script',
        'Sinkronisasi Pull database dari Google Sheets berhasil',
        'تمت مزامنة سحب قاعدة البيانات من Google Sheets بنجاح'
      );
      saveDatabase(db);
      res.json({ ok: true, pulledAt: db.site.settings.appsScript.lastSyncedAt });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? `Pull gagal: ${err.message}` : 'Pull dari Google Apps Script gagal.',
      });
    }
  });

  app.post('/api/admin/users', requireAuth, requireRoles('super_admin'), (req: AuthenticatedRequest, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rawUsername = String(req.body?.username || '').trim();
    const username = normalizeUsername(rawUsername || email.split('@')[0] || '');
    const password = String(req.body?.password || '');
    const role: AdminRole =
      req.body?.role === 'super_admin' || req.body?.role === 'admin' ? req.body.role : 'editor';

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || password.length < 8 || username.length < 3) {
      res.status(400).json({ error: 'Nama, Admin ID (min. 3), email valid, dan kata sandi minimal 8 karakter wajib diisi.' });
      return;
    }

    const db = loadDatabase();
    if (db.authAccounts.some((u) => u.email.toLowerCase() === email || (u.username && u.username.toLowerCase() === username))) {
      res.status(409).json({ error: 'Admin ID atau Email tersebut sudah terdaftar.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    const created = {
      id: createId('usr'),
      username,
      name: name.slice(0, 100),
      email: email.slice(0, 150),
      role,
      status: 'active' as const,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: now,
      lastActive: now.slice(0, 10),
    };
    db.authAccounts.push(created);
    logActivity(
      db,
      req.adminUser!.name,
      'Manajemen Pengguna',
      `Menambahkan akun ${role}: ${created.name} (ID: ${created.username} · ${created.email})`,
      `إضافة مستخدم بصلاحية ${role}: ${created.name}`
    );
    saveDatabase(db);
    res.status(201).json({
      id: created.id,
      username: created.username,
      name: created.name,
      email: created.email,
      role: created.role,
      status: created.status,
      lastActive: created.lastActive,
    });
  });

  app.put('/api/admin/users/:id', requireAuth, requireRoles('super_admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const target = db.authAccounts.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    if (req.body?.role && ['super_admin', 'admin', 'editor'].includes(req.body.role)) {
      target.role = req.body.role as AdminRole;
    }
    if (req.body?.status === 'active' || req.body?.status === 'inactive') {
      // Prevent disabling the last active super admin
      if (
        target.role === 'super_admin' &&
        req.body.status === 'inactive' &&
        db.authAccounts.filter((u) => u.role === 'super_admin' && u.status === 'active').length <= 1
      ) {
        res.status(400).json({ error: 'Tidak dapat menonaktifkan Super Admin aktif terakhir.' });
        return;
      }
      target.status = req.body.status;
    }
    logActivity(
      db,
      req.adminUser!.name,
      'Manajemen Pengguna',
      `Memperbarui peran/status akun ${target.email} (${target.role} · ${target.status})`,
      `تحديث حساب المستخدم ${target.email}`
    );
    saveDatabase(db);
    res.json({
      id: target.id,
      name: target.name,
      email: target.email,
      role: target.role,
      status: target.status,
      lastActive: target.lastActive,
    });
  });


  return app;
}
