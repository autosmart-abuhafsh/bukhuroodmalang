import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { AdminRole } from '../src/types/site';

export interface StoredAuthAccount {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  lastActive: string;
}

export interface SessionClaims {
  sub: string;
  username?: string;
  email: string;
  name: string;
  role: AdminRole;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: SessionClaims;
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const revokedTokens = new Set<string>();

export function normalizeUsername(raw: string): string {
  return (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

export function findAccountByIdentifier(
  accounts: StoredAuthAccount[],
  identifier: string
): StoredAuthAccount | undefined {
  const clean = (identifier || '').trim().toLowerCase();
  if (!clean) return undefined;
  return accounts.find(
    (a) => a.email.toLowerCase() === clean || (a.username && a.username.toLowerCase() === clean)
  );
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  if (!password || !hash || !salt) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function verifyServerPasscode(candidate: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured || !candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hasEnvAdminPasscode(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function signSessionToken(payload: Omit<SessionClaims, 'exp'>): string {
  const claims: SessionClaims = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionClaims | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const claims = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionClaims;
    if (!claims.sub || !claims.role || typeof claims.exp !== 'number' || claims.exp < Date.now()) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string): void {
  if (token) revokedTokens.add(token);
}

export function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const claims = verifySessionToken(token);
  if (!claims) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau telah berakhir. Silakan login kembali.' });
    return;
  }
  req.adminUser = claims;
  next();
}

export function requireRoles(...allowed: AdminRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowed.includes(req.adminUser.role)) {
      res.status(403).json({
        error: `Akses ditolak. Peran '${req.adminUser.role}' tidak memiliki izin untuk tindakan ini.`,
      });
      return;
    }
    next();
  };
}
