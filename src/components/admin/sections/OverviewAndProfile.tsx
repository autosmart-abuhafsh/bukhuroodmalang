import React, { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getTranslations } from '../../../data/translations';
import type { CompanyProfile, HeroContent } from '../../../types/site';
import { formatShortDate } from '../../../utils/validators';

export type AdminModuleId =
  | 'dashboard'
  | 'profile'
  | 'products'
  | 'production'
  | 'gallery'
  | 'media'
  | 'legality'
  | 'agreements'
  | 'leads'
  | 'content'
  | 'contact'
  | 'settings'
  | 'users'
  | 'activity';

export function DashboardOverviewPanel({ onSelectModule }: { onSelectModule: (m: AdminModuleId) => void }) {
  const { lang, state } = useApp();
  const publishedCount = state.products.filter((p) => p.published).length;
  const newLeadsCount = state.inquiries.filter((i) => i.status === 'new').length;
  const signedAgreementsCount = state.agreements.filter((a) => a.status === 'signed' || a.status === 'completed').length;
  const verifiedDocsCount = state.legalityDocuments.filter((d) => d.status === 'verified').length;

  const stats = [
    {
      label: lang === 'ar' ? 'المنتجات المنشورة' : 'Produk Dipublikasikan',
      value: `${publishedCount} / ${state.products.length}`,
      target: 'products' as AdminModuleId,
    },
    {
      label: lang === 'ar' ? 'الاتفاقيات التجارية (خاصة)' : 'Perjanjian Kerja Sama',
      value: `${signedAgreementsCount} / ${state.agreements.length}`,
      target: 'agreements' as AdminModuleId,
    },
    {
      label: lang === 'ar' ? 'طلبات الشركاء الجدد' : 'Calon Mitra Baru',
      value: `${newLeadsCount} (${state.inquiries.length})`,
      target: 'leads' as AdminModuleId,
    },
    {
      label: lang === 'ar' ? 'الوثائق القانونية' : 'Dokumen Legalitas',
      value: `${verifiedDocsCount} / ${state.legalityDocuments.length}`,
      target: 'legality' as AdminModuleId,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onSelectModule(s.target)}
            className="text-start bg-white p-5 rounded-lg border border-[#0B3027]/12 hover:border-[#C6A15B] transition-colors"
          >
            <p className="text-xs font-medium text-[#202522]/65">{s.label}</p>
            <p className="mt-2 font-display text-2xl font-semibold text-[#0B3027] tabular-nums">
              {s.value}
            </p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Partner Inquiries */}
        <div className="lg:col-span-7 bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#0B3027]">
              {lang === 'ar' ? 'أحدث طلبات الشركاء المحتملين' : 'Permintaan Calon Mitra Terbaru'}
            </h3>
            <button
              type="button"
              onClick={() => onSelectModule('leads')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3027] hover:text-[#946F2D]"
            >
              <span>{lang === 'ar' ? 'عرض الكل' : 'Lihat Semua'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {state.inquiries.length === 0 ? (
            <p className="text-sm text-[#202522]/65 py-4">
              {lang === 'ar' ? 'لا توجد طلبات مسجلة بعد.' : 'Belum ada permintaan mitra masuk.'}
            </p>
          ) : (
            <div className="divide-y divide-[#0B3027]/10">
              {state.inquiries.slice(0, 5).map((inq) => (
                <div key={inq.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B3027] truncate">{inq.companyName}</p>
                    <p className="text-xs text-[#202522]/70 truncate">
                      {inq.fullName} · {inq.city}, {inq.country} · {inq.productInterest}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#946F2D] whitespace-nowrap shrink-0">
                    {inq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-5 bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#0B3027]">
              {lang === 'ar' ? 'أحدث النشاطات' : 'Riwayat Aktivitas Terbaru'}
            </h3>
            <button
              type="button"
              onClick={() => onSelectModule('activity')}
              className="text-xs font-semibold text-[#0B3027] hover:text-[#946F2D]"
            >
              {lang === 'ar' ? 'السجل الكامل' : 'Semua Log'}
            </button>
          </div>
          <div className="divide-y divide-[#0B3027]/10">
            {state.activityLog.slice(0, 6).map((entry) => (
              <div key={entry.id} className="py-2.5 space-y-0.5">
                <p className="text-xs font-medium text-[#202522]">{entry.action[lang]}</p>
                <p className="text-[11px] text-[#202522]/60 tabular-nums">
                  {entry.actor} · {entry.module} · {formatShortDate(entry.timestamp, lang)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CompanyProfilePanel() {
  const { lang, state, saveCompanyProfile } = useApp();
  const t = getTranslations(lang);
  const [form, setForm] = useState<CompanyProfile>(() => structuredClone(state.companyProfile));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(structuredClone(state.companyProfile));
  }, [state.companyProfile]);

  const fields: Array<{ key: keyof CompanyProfile; labelId: string; labelAr: string }> = [
    { key: 'summary', labelId: 'Profil Perusahaan', labelAr: 'الملف التعريفي للشركة' },
    { key: 'history', labelId: 'Sejarah Perusahaan', labelAr: 'تاريخ الشركة' },
    { key: 'origin', labelId: 'Asal Produk', labelAr: 'أصل المنتجات' },
    { key: 'vision', labelId: 'Visi', labelAr: 'الرؤية' },
    { key: 'mission', labelId: 'Misi', labelAr: 'الرسالة' },
    { key: 'productionFocus', labelId: 'Fokus Produksi', labelAr: 'تركيز الإنتاج' },
    { key: 'qualityCommitment', labelId: 'Komitmen Kualitas', labelAr: 'الالتزام بالجودة' },
    { key: 'partnershipCommitment', labelId: 'Komitmen Kerja Sama Jangka Panjang', labelAr: 'الالتزام بالشراكة طويلة الأمد' },
  ];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveCompanyProfile(form);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B3027]/10 pb-4">
        <h3 className="font-display text-xl font-semibold text-[#0B3027]">
          {t.admin.menu.profile}
        </h3>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] disabled:opacity-60"
        >
          {saved && <Check className="w-4 h-4 text-[#C6A15B]" />}
          <span>{saving ? (lang === 'ar' ? 'جاري الحفظ...' : 'Menyimpan...') : t.admin.saveChanges}</span>
        </button>
      </div>

      <div className="space-y-6">
        {fields.map((field) => (
          <div key={field.key} className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-5 border-b border-[#0B3027]/10 last:border-b-0">
            <div>
              <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                {field.labelId} (Indonesia)
              </label>
              <textarea
                rows={3}
                value={form[field.key].id}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    [field.key]: { ...prev[field.key], id: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md focus:outline-none focus:border-[#0B3027]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                {field.labelAr} (العربية)
              </label>
              <textarea
                rows={3}
                dir="rtl"
                value={form[field.key].ar}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    [field.key]: { ...prev[field.key], ar: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic focus:outline-none focus:border-[#0B3027]"
              />
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}

export function WebsiteContentPanel() {
  const { lang, state, saveHeroContent } = useApp();
  const t = getTranslations(lang);
  const [heroForm, setHeroForm] = useState<HeroContent>(() => structuredClone(state.hero));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setHeroForm(structuredClone(state.hero));
  }, [state.hero]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveHeroContent(heroForm);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-5">
      <div className="flex items-center justify-between border-b border-[#0B3027]/10 pb-4">
        <h3 className="font-display text-xl font-semibold text-[#0B3027]">
          {t.admin.menu.content} — Hero Section (ID & AR)
        </h3>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] disabled:opacity-60"
        >
          {saved && <Check className="w-4 h-4 text-[#C6A15B]" />}
          <span>{saving ? (lang === 'ar' ? 'جاري الحفظ...' : 'Menyimpan...') : t.admin.saveChanges}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">Judul Utama Hero (ID)</label>
          <input
            type="text"
            value={heroForm.headline.id}
            onChange={(e) => setHeroForm({ ...heroForm, headline: { ...heroForm.headline, id: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">العنوان الرئيسي (AR)</label>
          <input
            type="text"
            dir="rtl"
            value={heroForm.headline.ar}
            onChange={(e) => setHeroForm({ ...heroForm, headline: { ...heroForm.headline, ar: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">Deskripsi Hero (ID)</label>
          <textarea
            rows={3}
            value={heroForm.description.id}
            onChange={(e) => setHeroForm({ ...heroForm, description: { ...heroForm.description, id: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">الوصف الرئيسي (AR)</label>
          <textarea
            rows={3}
            dir="rtl"
            value={heroForm.description.ar}
            onChange={(e) => setHeroForm({ ...heroForm, description: { ...heroForm.description, ar: e.target.value } })}
            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-[#0B3027] mb-1.5">
            {lang === 'ar' ? 'رابط صورة الغلاف الرئيسي' : 'Pilih Gambar Hero (dari Media Library / URL)'}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={heroForm.imageUrl}
              onChange={(e) => setHeroForm({ ...heroForm, imageUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
            >
              {state.mediaLibrary
                .filter((m) => m.type === 'image')
                .map((m) => (
                  <option key={m.id} value={m.url}>
                    {m.name}
                  </option>
                ))}
            </select>
            <input
              type="text"
              dir="ltr"
              value={heroForm.imageUrl}
              onChange={(e) => setHeroForm({ ...heroForm, imageUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-mono"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
