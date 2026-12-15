import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { INITIAL_SITE_STATE } from '../src/data/seedData';
import type { PublicSitePayload, SiteState } from '../src/types/site';
import type { StoredAuthAccount } from './auth';

export interface DatabaseDocument {
  site: SiteState;
  authAccounts: StoredAuthAccount[];
  appsScriptSecret?: string;
}

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME
);
const BUNDLED_DATA_ROOT = path.resolve(process.cwd(), 'data');
const BUNDLED_DB_FILE = path.join(BUNDLED_DATA_ROOT, 'database.json');
const DATA_ROOT = IS_SERVERLESS ? path.join(os.tmpdir(), 'bukhur-malang-data') : BUNDLED_DATA_ROOT;
const DB_FILE = path.join(DATA_ROOT, 'database.json');
export const PUBLIC_UPLOADS_DIR = path.join(DATA_ROOT, 'uploads', 'public');
export const PRIVATE_UPLOADS_DIR = path.join(DATA_ROOT, 'uploads', 'private');

const PUBLIC_MIME_MAP: Record<string, { ext: string; type: 'image' | 'video' | 'document' }> = {
  'image/jpeg': { ext: '.jpg', type: 'image' },
  'image/png': { ext: '.png', type: 'image' },
  'image/webp': { ext: '.webp', type: 'image' },
  'video/mp4': { ext: '.mp4', type: 'video' },
  'video/webm': { ext: '.webm', type: 'video' },
  'application/pdf': { ext: '.pdf', type: 'document' },
};

const PRIVATE_SIGNED_MIME_MAP: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function ensureDirectories(): void {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
  fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_UPLOADS_DIR, { recursive: true });
}

function buildSeedDatabase(): DatabaseDocument {
  const site = structuredClone(INITIAL_SITE_STATE);
  const envUrl = String(process.env.APPS_SCRIPT_WEB_APP_URL || '').trim();
  const envSecret = String(process.env.APPS_SCRIPT_SECRET || '').trim();
  if (envUrl) {
    site.settings.appsScript = {
      enabled: true,
      webAppUrl: envUrl,
      hasSecret: Boolean(envSecret),
      lastSyncedAt: '',
      lastSyncStatus: 'Terkonfigurasi via Environment Variable',
    };
  }
  return {
    site,
    authAccounts: [],
    appsScriptSecret: envSecret,
  };
}

export function loadDatabase(): DatabaseDocument {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    if (IS_SERVERLESS && fs.existsSync(BUNDLED_DB_FILE)) {
      try {
        fs.copyFileSync(BUNDLED_DB_FILE, DB_FILE);
      } catch {
        // Fall through to seed database if copy fails
      }
    }
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = buildSeedDatabase();
    saveDatabase(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseDocument>;
    const secret = typeof parsed.appsScriptSecret === 'string' ? parsed.appsScriptSecret : '';
    const site: SiteState = {
      ...structuredClone(INITIAL_SITE_STATE),
      ...(parsed.site ?? {}),
      hero: { ...INITIAL_SITE_STATE.hero, ...(parsed.site?.hero ?? {}) },
      companyProfile: { ...INITIAL_SITE_STATE.companyProfile, ...(parsed.site?.companyProfile ?? {}) },
      contact: { ...INITIAL_SITE_STATE.contact, ...(parsed.site?.contact ?? {}) },
      settings: {
        ...INITIAL_SITE_STATE.settings,
        ...(parsed.site?.settings ?? {}),
        storageMode: 'server_persistent',
        appsScript: {
          enabled: Boolean(parsed.site?.settings?.appsScript?.enabled),
          webAppUrl: String(parsed.site?.settings?.appsScript?.webAppUrl || ''),
          hasSecret: Boolean(secret),
          lastSyncedAt: String(parsed.site?.settings?.appsScript?.lastSyncedAt || ''),
          lastSyncStatus: String(parsed.site?.settings?.appsScript?.lastSyncStatus || ''),
        },
      },
    };
    return {
      site,
      authAccounts: Array.isArray(parsed.authAccounts) ? parsed.authAccounts : [],
      appsScriptSecret: secret,
    };
  } catch {
    const fallback: DatabaseDocument = {
      site: structuredClone(INITIAL_SITE_STATE),
      authAccounts: [],
      appsScriptSecret: '',
    };
    saveDatabase(fallback);
    return fallback;
  }
}

export function saveDatabase(db: DatabaseDocument): void {
  ensureDirectories();
  // Sync public-safe user metadata (never expose password hashes or salts)
  db.site.users = db.authAccounts.map((acc) => ({
    id: acc.id,
    username: acc.username,
    name: acc.name,
    email: acc.email,
    role: acc.role,
    status: acc.status,
    lastActive: acc.lastActive,
  }));

  if (db.site.settings.appsScript) {
    db.site.settings.appsScript.hasSecret = Boolean(db.appsScriptSecret);
  }

  const tmpPath = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_FILE);
}

/**
 * Strictly strips all private agreements, signed documents, partner leads,
 * admin accounts, Apps Script integration config, and audit logs before sending site data to public visitors.
 */
export function buildPublicSitePayload(site: SiteState): PublicSitePayload {
  const { appsScript: _hiddenAppsScript, ...publicSettings } = site.settings;
  return {
    hero: site.hero,
    companyProfile: site.companyProfile,
    products: site.products.filter((p) => p.published),
    productionStages: site.productionStages,
    legalityDocuments: site.legalityDocuments.filter((d) => d.visibility !== 'private_admin'),
    gallery: site.gallery,
    contact: site.contact,
    settings: publicSettings,
  };
}

export function resolveConfinedFile(baseDir: string, fileName: string): string | null {
  const safeBase = path.basename(fileName);
  if (!safeBase || safeBase !== fileName || safeBase.includes('..')) {
    return null;
  }
  const resolved = path.resolve(baseDir, safeBase);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

export function savePublicUpload(
  originalName: string,
  mimeType: string,
  base64Data: string
): { fileName: string; url: string; type: 'image' | 'video' | 'document'; sizeBytes: number } {
  ensureDirectories();
  const allowed = PUBLIC_MIME_MAP[mimeType];
  if (!allowed) {
    throw new Error('Format berkas tidak didukung. Gunakan JPG, PNG, WEBP, MP4, WEBM, atau PDF.');
  }

  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > 18 * 1024 * 1024) {
    throw new Error('Ukuran berkas tidak valid (maksimal 18 MB).');
  }

  const safeSlug = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40) || 'media';
  const fileName = `${safeSlug}_${crypto.randomUUID().slice(0, 8)}${allowed.ext}`;
  const target = resolveConfinedFile(PUBLIC_UPLOADS_DIR, fileName);
  if (!target) throw new Error('Nama berkas tidak valid.');

  fs.writeFileSync(target, buffer);
  return {
    fileName,
    url: `/uploads/public/${fileName}`,
    type: allowed.type,
    sizeBytes: buffer.length,
  };
}

export function deletePublicUploadByUrl(url: string): void {
  if (!url.startsWith('/uploads/public/')) return;
  const fileName = url.slice('/uploads/public/'.length);
  const target = resolveConfinedFile(PUBLIC_UPLOADS_DIR, fileName);
  if (target && fs.existsSync(target)) {
    try {
      fs.unlinkSync(target);
    } catch {
      // Ignore cleanup errors
    }
  }
}

export function savePrivateSignedDocument(
  originalName: string,
  mimeType: string,
  base64Data: string
): { fileId: string; fileName: string; mimeType: string; sizeBytes: number } {
  ensureDirectories();
  const ext = PRIVATE_SIGNED_MIME_MAP[mimeType];
  if (!ext) {
    throw new Error('Dokumen bertanda tangan harus berformat PDF, JPG, PNG, atau WEBP.');
  }

  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > 18 * 1024 * 1024) {
    throw new Error('Ukuran dokumen tidak valid (maksimal 18 MB).');
  }

  const fileId = `signed_${crypto.randomUUID()}${ext}`;
  const target = resolveConfinedFile(PRIVATE_UPLOADS_DIR, fileId);
  if (!target) throw new Error('Nama dokumen tidak valid.');

  fs.writeFileSync(target, buffer);
  return {
    fileId,
    fileName: path.basename(originalName).slice(0, 120) || fileId,
    mimeType,
    sizeBytes: buffer.length,
  };
}

export function deletePrivateSignedDocument(fileId: string): void {
  const target = resolveConfinedFile(PRIVATE_UPLOADS_DIR, fileId);
  if (target && fs.existsSync(target)) {
    try {
      fs.unlinkSync(target);
    } catch {
      // Ignore cleanup errors
    }
  }
}
