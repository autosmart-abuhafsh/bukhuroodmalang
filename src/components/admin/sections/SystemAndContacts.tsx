import React, { useEffect, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Code2,
  Copy,
  Database,
  Download,
  Globe2,
  Link2,
  Search,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { CODE_GS_CODE, SETUP_GS_CODE } from '../../../data/appsScriptTemplates';
import { getTranslations } from '../../../data/translations';
import type { AdminRole, OfficialContact, SiteSettings } from '../../../types/site';
import { formatShortDate } from '../../../utils/validators';

export function ContactManagerPanel() {
  const { lang, state, saveContact } = useApp();
  const t = getTranslations(lang);
  const [form, setForm] = useState<OfficialContact>(() => structuredClone(state.contact));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(structuredClone(state.contact));
  }, [state.contact]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveContact(form);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-5">
      <div className="flex items-center justify-between border-b border-[#0B3027]/10 pb-4">
        <h3 className="font-display text-xl font-semibold text-[#0B3027]">{t.admin.menu.contact}</h3>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md disabled:opacity-60"
        >
          {saved && <Check className="w-4 h-4 text-[#C6A15B]" />}
          <span>{saving ? '...' : t.admin.saveChanges}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Nomor WhatsApp</label>
          <input
            type="text"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Email Resmi</label>
          <input
            type="text"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Alamat Perusahaan (ID)</label>
          <input
            type="text"
            value={form.companyAddress.id}
            onChange={(e) => setForm({ ...form, companyAddress: { ...form.companyAddress, id: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">عنوان الشركة (AR)</label>
          <input
            type="text"
            dir="rtl"
            value={form.companyAddress.ar}
            onChange={(e) => setForm({ ...form, companyAddress: { ...form.companyAddress, ar: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Alamat Produksi (ID)</label>
          <input
            type="text"
            value={form.productionAddress.id}
            onChange={(e) =>
              setForm({ ...form, productionAddress: { ...form.productionAddress, id: e.target.value } })
            }
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">عنوان الإنتاج (AR)</label>
          <input
            type="text"
            dir="rtl"
            value={form.productionAddress.ar}
            onChange={(e) =>
              setForm({ ...form, productionAddress: { ...form.productionAddress, ar: e.target.value } })
            }
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Instagram</label>
          <input
            type="text"
            value={form.instagram}
            onChange={(e) => setForm({ ...form, instagram: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Facebook</label>
          <input
            type="text"
            value={form.facebook}
            onChange={(e) => setForm({ ...form, facebook: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">LinkedIn</label>
          <input
            type="text"
            value={form.linkedin}
            onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Google Maps URL</label>
          <input
            type="url"
            dir="ltr"
            value={form.googleMapsUrl}
            onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">Jam Operasional (ID)</label>
          <input
            type="text"
            value={form.operatingHours.id}
            onChange={(e) => setForm({ ...form, operatingHours: { ...form.operatingHours, id: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1">ساعات العمل (AR)</label>
          <input
            type="text"
            dir="rtl"
            value={form.operatingHours.ar}
            onChange={(e) => setForm({ ...form, operatingHours: { ...form.operatingHours, ar: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027]">
        <input
          type="checkbox"
          checked={form.isPlaceholder}
          onChange={(e) => setForm({ ...form, isPlaceholder: e.target.checked })}
        />
        <span>Tampilkan catatan bahwa informasi kontak sedang menunggu pembaruan final</span>
      </label>
    </form>
  );
}

export function SettingsManagerPanel() {
  const {
    lang,
    state,
    saveSettings,
    testAppsScriptConnection,
    pushToAppsScript,
    pullFromAppsScript,
    notifySuccess,
  } = useApp();
  const t = getTranslations(lang);
  const [form, setForm] = useState<SiteSettings>(() => structuredClone(state.settings));
  const [appsScriptUrl, setAppsScriptUrl] = useState(state.settings.appsScript?.webAppUrl || '');
  const [appsScriptEnabled, setAppsScriptEnabled] = useState(Boolean(state.settings.appsScript?.enabled));
  const [appsScriptSecret, setAppsScriptSecret] = useState('');
  const [activeGsTab, setActiveGsTab] = useState<'setup' | 'code'>('setup');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [syncBusy, setSyncBusy] = useState<'test' | 'push' | 'pull' | null>(null);
  const [testResult, setTestResult] = useState('');
  const [sheetUrlResult, setSheetUrlResult] = useState('');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  useEffect(() => {
    setForm(structuredClone(state.settings));
    setAppsScriptUrl(state.settings.appsScript?.webAppUrl || '');
    setAppsScriptEnabled(Boolean(state.settings.appsScript?.enabled));
  }, [state.settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings({
        ...form,
        appsScript: {
          enabled: appsScriptEnabled,
          webAppUrl: appsScriptUrl.trim(),
          hasSecret: Boolean(state.settings.appsScript?.hasSecret || appsScriptSecret.trim()),
          lastSyncedAt: state.settings.appsScript?.lastSyncedAt || '',
          lastSyncStatus: state.settings.appsScript?.lastSyncStatus || '',
        },
        ...(appsScriptSecret.trim() ? { appsScriptSecret: appsScriptSecret.trim() } : {}),
      });
      setAppsScriptSecret('');
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleTestAppsScript = async () => {
    setSyncBusy('test');
    setTestResult('');
    try {
      const res = await testAppsScriptConnection({
        webAppUrl: appsScriptUrl.trim() || undefined,
        apiSecret: appsScriptSecret.trim() || undefined,
      });
      setTestResult(res.message);
      if (res.spreadsheetUrl) setSheetUrlResult(res.spreadsheetUrl);
    } finally {
      setSyncBusy(null);
    }
  };

  const handlePushAppsScript = async () => {
    setSyncBusy('push');
    try {
      const res = await pushToAppsScript({
        webAppUrl: appsScriptUrl.trim() || undefined,
        apiSecret: appsScriptSecret.trim() || undefined,
      });
      if (res.spreadsheetUrl) setSheetUrlResult(res.spreadsheetUrl);
      setTestResult('Sinkronisasi Push berhasil — seluruh 8 tabel di Google Sheets telah diperbarui.');
    } finally {
      setSyncBusy(null);
    }
  };

  const handlePullAppsScript = async () => {
    setSyncBusy('pull');
    try {
      await pullFromAppsScript({
        webAppUrl: appsScriptUrl.trim() || undefined,
        apiSecret: appsScriptSecret.trim() || undefined,
      });
    } finally {
      setSyncBusy(null);
    }
  };

  const handleCopyGs = async (fileName: 'setup.gs' | 'code.gs', content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedFile(fileName);
      notifySuccess(`Kode ${fileName} berhasil disalin ke clipboard.`);
      window.setTimeout(() => setCopiedFile(null), 2500);
    } catch {
      notifySuccess(`Silakan salin manual isi ${fileName} dari kotak kode.`);
    }
  };

  const handleDownloadGs = (fileName: 'setup.gs' | 'code.gs', content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bukhur-malang-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeGsCode = activeGsTab === 'setup' ? SETUP_GS_CODE : CODE_GS_CODE;
  const activeGsFileName = activeGsTab === 'setup' ? 'setup.gs' : 'code.gs';

  return (
    <div className="space-y-6">
      {/* 1. General Website Settings */}
      <form onSubmit={handleSave} className="bg-white p-5 sm:p-6 rounded-lg border border-[#0B3027]/12 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B3027]/10 pb-4">
          <h3 className="font-display text-xl font-semibold text-[#0B3027]">{t.admin.menu.settings}</h3>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md disabled:opacity-60"
          >
            {saved && <Check className="w-4 h-4 text-[#C6A15B]" />}
            <span>{saving ? '...' : t.admin.saveChanges}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B3027] mb-1">Nama Website</label>
            <input
              type="text"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B3027] mb-1">Status Penyimpanan Data</label>
            <input
              type="text"
              readOnly
              value={
                state.settings.appsScript?.enabled && state.settings.appsScript?.webAppUrl
                  ? 'Backend Server + Sinkronisasi Google Apps Script (Aktif)'
                  : 'Backend Server Permanen (Siap Dihubungkan ke Google Apps Script)'
              }
              className="w-full px-3 py-2 text-xs bg-[#F8F5ED] border border-[#0B3027]/15 rounded-md text-[#0B3027] font-medium"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B3027] mb-1">Deskripsi SEO (ID)</label>
            <textarea
              rows={2}
              value={form.seoDescriptionId}
              onChange={(e) => setForm({ ...form, seoDescriptionId: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B3027] mb-1">وصف SEO (AR)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={form.seoDescriptionAr}
              onChange={(e) => setForm({ ...form, seoDescriptionAr: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027]">
          <input
            type="checkbox"
            checked={form.showDemoMarkers}
            onChange={(e) => setForm({ ...form, showDemoMarkers: e.target.checked })}
          />
          <span>Tampilkan penanda data contoh pada katalog</span>
        </label>

        {/* 2. Integrasi Server & Database Google Apps Script (setup.gs & code.gs) */}
        <div className="pt-5 border-t border-[#0B3027]/12 space-y-4" data-testid="apps-script-settings">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Database className="w-5 h-5 text-[#946F2D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="font-display text-lg font-semibold text-[#0B3027]">
                  Integrasi Database Google Apps Script (setup.gs &amp; code.gs)
                </h4>
                <p className="text-xs text-[#202522]/75 mt-0.5 leading-relaxed">
                  Hubungkan website BUKHUR MALANG ke Google Sheets &amp; Google Drive melalui Google Apps Script Web App.
                  URL Web App divalidasi ketat (<code className="text-[#0B3027]">https://script.google.com/macros/s/.../exec</code>) dan API Secret disimpan aman di server.
                </p>
              </div>
            </div>
            {state.settings.appsScript?.lastSyncedAt && (
              <span className="text-[11px] font-medium text-[#0B3027] bg-[#F8F5ED] border border-[#C6A15B]/45 px-2.5 py-1 rounded">
                Sinkron terakhir: {formatShortDate(state.settings.appsScript.lastSyncedAt, lang)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apps-script-url" className="block text-xs font-semibold text-[#0B3027] mb-1">
                URL Web App Google Apps Script (hasil Deploy)
              </label>
              <input
                id="apps-script-url"
                type="url"
                dir="ltr"
                value={appsScriptUrl}
                onChange={(e) => setAppsScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full px-3 py-2 text-xs bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-mono"
              />
            </div>

            <div>
              <label htmlFor="apps-script-secret" className="block text-xs font-semibold text-[#0B3027] mb-1">
                API_SECRET (dari Execution Log setup.gs)
                {state.settings.appsScript?.hasSecret && (
                  <span className="ms-2 text-[11px] font-normal text-emerald-700">
                    (Tersimpan aman di server — isi hanya untuk mengganti)
                  </span>
                )}
              </label>
              <input
                id="apps-script-secret"
                type="password"
                dir="ltr"
                value={appsScriptSecret}
                onChange={(e) => setAppsScriptSecret(e.target.value)}
                placeholder={state.settings.appsScript?.hasSecret ? '••••••••••••••••••••' : 'Tempel BM-... dari setup.gs'}
                className="w-full px-3 py-2 text-xs bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027]">
              <input
                type="checkbox"
                checked={appsScriptEnabled}
                onChange={(e) => setAppsScriptEnabled(e.target.checked)}
              />
              <span>Aktifkan konektor database Google Apps Script</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={syncBusy !== null || !appsScriptUrl.trim()}
                onClick={() => void handleTestAppsScript()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#0B3027]/25 text-[#0B3027] rounded-md hover:bg-[#F8F5ED] disabled:opacity-50"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{syncBusy === 'test' ? 'Menguji...' : 'Uji Koneksi'}</span>
              </button>

              <button
                type="button"
                disabled={syncBusy !== null || !appsScriptUrl.trim()}
                onClick={() => void handlePushAppsScript()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] disabled:opacity-50"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>{syncBusy === 'push' ? 'Mengirim...' : 'Push ke Google Sheets'}</span>
              </button>

              <button
                type="button"
                disabled={syncBusy !== null || !appsScriptUrl.trim()}
                onClick={() => void handlePullAppsScript()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#123D31] text-[#F8F5ED] rounded-md hover:bg-[#0B3027] disabled:opacity-50"
              >
                <CloudDownload className="w-3.5 h-3.5 text-[#DCC18A]" />
                <span>{syncBusy === 'pull' ? 'Menarik...' : 'Pull dari Google Sheets'}</span>
              </button>
            </div>
          </div>

          {testResult && (
            <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex flex-wrap items-center justify-between gap-2">
              <span>{testResult}</span>
              {sheetUrlResult && (
                <a
                  href={sheetUrlResult}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-[#0B3027] hover:text-[#123D31]"
                >
                  Buka Google Sheet
                </a>
              )}
            </div>
          )}

          <div className="p-3.5 rounded-md bg-[#F8F5ED] border border-[#0B3027]/12 text-xs text-[#202522]/85 space-y-1">
            <p className="font-semibold text-[#0B3027]">Alur Pemasangan di Google Sheets:</p>
            <ol className="list-decimal list-inside space-y-0.5 leading-relaxed">
              <li>Buka Google Sheet Anda, lalu pilih menu <strong>Ekstensi &rarr; Apps Script</strong>.</li>
              <li>Buat dua file: <code className="font-mono text-[#0B3027]">setup.gs</code> dan <code className="font-mono text-[#0B3027]">code.gs</code>, lalu tempel kode dari tab di bawah ini.</li>
              <li>Pilih fungsi <code className="font-mono text-[#0B3027]">setupBukhurMalangDatabase</code> dan klik <strong>Run</strong> &mdash; 8 tabel database akan langsung muncul di Google Sheet tersebut, lalu salin <code className="font-mono text-[#0B3027]">API_SECRET</code> dari Execution Log.</li>
              <li>Klik <strong>Deploy &rarr; New deployment &rarr; Web App</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>), tempel URL <code className="font-mono text-[#0B3027]">.../exec</code> &amp; <code className="font-mono text-[#0B3027]">API_SECRET</code> di atas, lalu klik <strong>Push ke Google Sheets</strong>.</li>
            </ol>
          </div>

          {/* Code Viewer Tabs for setup.gs & code.gs */}
          <div className="rounded-lg border border-[#0B3027]/15 overflow-hidden bg-[#0B3027]">
            <div className="px-4 py-3 bg-[#123D31] border-b border-[#C6A15B]/25 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setActiveGsTab('setup')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    activeGsTab === 'setup'
                      ? 'bg-[#C6A15B] text-[#0B3027]'
                      : 'text-[#F8F5ED]/80 hover:text-white bg-[#0B3027]/50'
                  }`}
                >
                  setup.gs (Inisialisasi DB)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGsTab('code')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    activeGsTab === 'code'
                      ? 'bg-[#C6A15B] text-[#0B3027]'
                      : 'text-[#F8F5ED]/80 hover:text-white bg-[#0B3027]/50'
                  }`}
                >
                  code.gs (Server API)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyGs(activeGsFileName, activeGsCode)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 text-[#F8F5ED] border border-white/20 rounded-md hover:bg-white/20"
                >
                  {copiedFile === activeGsFileName ? (
                    <Check className="w-3.5 h-3.5 text-[#DCC18A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#DCC18A]" />
                  )}
                  <span>{copiedFile === activeGsFileName ? 'Tersalin' : `Salin ${activeGsFileName}`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadGs(activeGsFileName, activeGsCode)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh {activeGsFileName}</span>
                </button>
              </div>
            </div>

            <pre
              dir="ltr"
              className="p-4 text-[11px] leading-relaxed text-[#F8F5ED]/90 font-mono overflow-x-auto max-h-72 overflow-y-auto"
            >
              <code>{activeGsCode}</code>
            </pre>
          </div>
        </div>
      </form>

      {/* 3. Deploy Readiness (Vercel & GitHub Pages) */}
      <div className="bg-white p-5 sm:p-6 rounded-lg border border-[#0B3027]/12 space-y-3">
        <div className="flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-[#946F2D]" aria-hidden="true" />
          <h4 className="font-display text-base font-semibold text-[#0B3027]">
            Kesiapan Deploy Vercel (vercel.app) &amp; GitHub Pages (github.io)
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#202522]/80">
          <div className="p-3.5 rounded-md bg-[#F8F5ED]/75 border border-[#0B3027]/10 space-y-1">
            <p className="font-semibold text-[#0B3027]">Vercel (vercel.app)</p>
            <p className="leading-relaxed">
              Konfigurasi SPA rewrite (<code className="font-mono text-[#0B3027]">vercel.json</code>), fungsi API Serverless (<code className="font-mono text-[#0B3027]">api/[...route].ts</code>), dan dependensi <code className="font-mono text-[#0B3027]">esbuild</code> sudah selaras untuk <code className="font-mono text-[#0B3027]">npm install &amp;&amp; npm run build</code>. Untuk deploy produksi di Vercel, tambahkan Environment Variables <code className="font-mono text-[#0B3027]">ADMIN_PASSCODE</code> &amp; <code className="font-mono text-[#0B3027]">SESSION_SECRET</code> lalu hubungkan ke Google Apps Script untuk database permanen.
            </p>
          </div>
          <div className="p-3.5 rounded-md bg-[#F8F5ED]/75 border border-[#0B3027]/10 space-y-1">
            <p className="font-semibold text-[#0B3027]">GitHub Pages (github.io)</p>
            <p className="leading-relaxed">
              Workflow otomatis <code className="font-mono text-[#0B3027]">.github/workflows/deploy-pages.yml</code> dan fallback <code className="font-mono text-[#0B3027]">public/404.html</code> siap aktif begitu push ke branch <code className="font-mono text-[#0B3027]">main</code>.
            </p>
          </div>
        </div>
      </div>

      {/* 4. JSON Backup Export */}
      <div className="bg-white p-5 sm:p-6 rounded-lg border border-[#0B3027]/12 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h4 className="font-display text-base font-semibold text-[#0B3027]">
            {lang === 'ar' ? 'تصدير نسخة احتياطية JSON' : 'Ekspor Cadangan Database (JSON)'}
          </h4>
          <p className="text-xs text-[#202522]/70 mt-0.5">
            {lang === 'ar'
              ? 'قم بتنزيل نسخة كاملة من بيانات الموقع والمنتجات والاتفاقيات لأغراض الأرشفة.'
              : 'Unduh cadangan lengkap database termasuk produk, profil, calon mitra, dan perjanjian kerja sama.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#0B3027]/25 text-[#0B3027] rounded-md hover:bg-[#F8F5ED]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Ekspor JSON</span>
        </button>
      </div>
    </div>
  );
}

export function UsersManagerPanel() {
  const { lang, state, addAdminUser, updateAdminUser } = useApp();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [submitting, setSubmitting] = useState(false);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 8) return;
    setSubmitting(true);
    try {
      await addAdminUser({
        name: name.trim(),
        username: username.trim() || undefined,
        email: email.trim(),
        password,
        role,
      });
      setName('');
      setUsername('');
      setEmail('');
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAddUser} className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#0B3027]">
            {lang === 'ar' ? 'إدارة المستخدمين والصلاحيات (RBAC)' : 'Manajemen Pengguna & Hak Akses (RBAC)'}
          </h3>
          <p className="text-xs text-[#202522]/70 mt-0.5">
            {lang === 'ar'
              ? 'أضف حسابات Super Admin أو Admin أو Editor باستخدام Admin ID وكلمات مرور مشفرة (scrypt).'
              : 'Buat akun Super Admin, Admin, atau Editor dengan Admin ID (username) & kata sandi terenkripsi (scrypt).'}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            type="text"
            required
            placeholder="Nama Pengelola"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          />
          <input
            type="text"
            placeholder="Admin ID (opsional)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          />
          <input
            type="email"
            required
            placeholder="email@bukhurmalang.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Kata sandi (min. 8)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          >
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md disabled:opacity-60"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{submitting ? '...' : 'Tambah Akun'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white rounded-lg border border-[#0B3027]/12 overflow-x-auto">
        <table className="w-full text-start border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#0B3027]/10 bg-[#F8F5ED]/70 text-xs text-[#0B3027]">
              <th className="py-3 px-4 text-start font-semibold">Nama</th>
              <th className="py-3 px-4 text-start font-semibold">Admin ID</th>
              <th className="py-3 px-4 text-start font-semibold">Email</th>
              <th className="py-3 px-4 text-start font-semibold">Hak Akses</th>
              <th className="py-3 px-4 text-start font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B3027]/10">
            {state.users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-semibold text-[#0B3027]">{u.name}</td>
                <td className="py-3 px-4 text-xs font-mono text-[#0B3027]/85">{u.username || '-'}</td>
                <td className="py-3 px-4 text-xs text-[#202522]/80">{u.email}</td>
                <td className="py-3 px-4 text-xs">
                  <select
                    aria-label={`Peran ${u.email}`}
                    value={u.role}
                    onChange={(e) => void updateAdminUser(u.id, { role: e.target.value as AdminRole })}
                    className="px-2.5 py-1 text-xs bg-[#F8F5ED] border border-[#0B3027]/20 rounded"
                  >
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                  </select>
                </td>
                <td className="py-3 px-4 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      void updateAdminUser(u.id, { status: u.status === 'active' ? 'inactive' : 'active' })
                    }
                    className={`underline font-semibold ${u.status === 'active' ? 'text-[#0B3027]' : 'text-red-700'}`}
                  >
                    {u.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ActivityLogPanel() {
  const { lang, state } = useApp();
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');

  const modules = Array.from(new Set(state.activityLog.map((e) => e.module)));
  const filtered = state.activityLog.filter((e) => {
    if (moduleFilter !== 'all' && e.module !== moduleFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return [e.actor, e.module, e.action.id, e.action.ar].join(' ').toLowerCase().includes(q);
  });

  return (
    <div className="bg-white rounded-lg border border-[#0B3027]/12 overflow-hidden">
      <div className="px-6 py-4 border-b border-[#0B3027]/10 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-xl font-semibold text-[#0B3027]">
          {lang === 'ar' ? 'سجل النشاطات الإدارية' : 'Riwayat Aktivitas'} ({filtered.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#0B3027]/45 absolute start-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari aktivitas..."
              className="ps-8 pe-3 py-1.5 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          >
            <option value="all">Semua Modul</option>
            {modules.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="divide-y divide-[#0B3027]/10">
        {filtered.map((entry) => (
          <div key={entry.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[#202522]">{entry.action[lang]}</p>
              <p className="text-xs text-[#202522]/65">
                {entry.actor} · {entry.module}
              </p>
            </div>
            <span className="text-xs text-[#202522]/60 tabular-nums whitespace-nowrap">
              {formatShortDate(entry.timestamp, lang)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
