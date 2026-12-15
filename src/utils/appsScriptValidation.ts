export interface AppsScriptValidationResult {
  ok: boolean;
  normalizedUrl?: string;
  error?: string;
}

/**
 * Strictly validates a Google Apps Script Web App deployment URL to prevent SSRF.
 * Only permits official HTTPS Google Apps Script Web App endpoints ending in /exec.
 */
export function validateAppsScriptWebAppUrl(rawUrl: string): AppsScriptValidationResult {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'URL Web App Google Apps Script wajib diisi.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Format URL tidak valid.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'URL Apps Script harus menggunakan protokol HTTPS.' };
  }

  if (parsed.hostname !== 'script.google.com') {
    return {
      ok: false,
      error: 'Host tidak diizinkan. Gunakan URL resmi https://script.google.com/macros/s/.../exec',
    };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return { ok: false, error: 'URL tidak boleh mengandung kredensial atau port khusus.' };
  }

  const validPath =
    /^\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(parsed.pathname) ||
    /^\/a\/macros\/[A-Za-z0-9.-]+\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(parsed.pathname);

  if (!validPath) {
    return {
      ok: false,
      error: 'Path URL harus berupa Web App deployment resmi Google Apps Script (/macros/s/.../exec).',
    };
  }

  return {
    ok: true,
    normalizedUrl: `${parsed.origin}${parsed.pathname}`,
  };
}
