import React, { useState } from 'react';
import { Check, FileCheck2, Search, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getTranslations } from '../../../data/translations';
import { fileToBase64 } from '../../../services/apiClient';
import type {
  DocumentVerificationStatus,
  DocumentVisibility,
  InquiryStatus,
} from '../../../types/site';
import { canRolePerform } from '../../../utils/agreementUtils';
import { formatShortDate } from '../../../utils/validators';

export function LegalityManagerPanel() {
  const { lang, state, updateLegalityDoc, uploadMediaFile } = useApp();
  const t = getTranslations(lang);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DocumentVerificationStatus | 'all'>('all');

  const filteredDocs = state.legalityDocuments.filter((doc) => {
    if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return [doc.title.id, doc.title.ar, doc.referencePlaceholder, doc.description.id]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const handleDocChange = async (
    id: string,
    patch: {
      referencePlaceholder?: string;
      visibility?: DocumentVisibility;
      status?: DocumentVerificationStatus;
      fileUrl?: string;
      fileName?: string;
    }
  ) => {
    await updateLegalityDoc(id, patch);
    setSavedId(id);
    window.setTimeout(() => setSavedId(null), 1500);
  };

  const handleUploadAttachment = async (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(docId);
    try {
      const base64Data = await fileToBase64(file);
      const uploaded = await uploadMediaFile({
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      });
      await handleDocChange(docId, {
        fileUrl: uploaded.url,
        fileName: uploaded.name,
      });
    } finally {
      setUploadingId(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-[#C6A15B]/50 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#946F2D] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-[#202522]/85">
          {t.legalityPage.distinctionGovDesc}
        </p>
      </div>

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-lg border border-[#0B3027]/12 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#0B3027]/45 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث في الوثائق القانونية...' : 'Cari dokumen legalitas atau nomor referensi...'}
            className="w-full ps-9 pe-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          />
        </div>
        <select
          aria-label="Filter status verifikasi dokumen"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DocumentVerificationStatus | 'all')}
          className="px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
        >
          <option value="all">Semua Status Verifikasi</option>
          <option value="verified">{t.legalityPage.statusLabels.verified}</option>
          <option value="pending_verification">{t.legalityPage.statusLabels.pending_verification}</option>
          <option value="placeholder_demo">{t.legalityPage.statusLabels.placeholder_demo}</option>
        </select>
      </div>

      <div className="space-y-4">
        {filteredDocs.map((doc) => (
          <div key={doc.id} className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#946F2D]">
                  {t.legalityPage.categories[doc.category]}
                </p>
                <h4 className="font-display text-base font-semibold text-[#0B3027]">{doc.title[lang]}</h4>
              </div>
              <div className="flex items-center gap-2">
                {savedId === doc.id && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3027]">
                    <Check className="w-3.5 h-3.5 text-[#C6A15B]" /> Tersimpan
                  </span>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#0B3027]/25 text-[#0B3027] rounded-md cursor-pointer hover:bg-[#F8F5ED]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingId === doc.id ? 'Mengunggah...' : doc.fileName ? 'Ganti Berkas' : 'Unggah PDF/Foto'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleUploadAttachment(doc.id, e)}
                    disabled={uploadingId === doc.id}
                  />
                </label>
              </div>
            </div>

            {doc.fileName && doc.fileUrl && (
              <div className="flex items-center gap-2 text-xs text-[#0B3027] bg-[#F8F5ED] px-3 py-2 rounded border border-[#C6A15B]/35">
                <FileCheck2 className="w-4 h-4 text-[#946F2D]" />
                <span className="font-medium truncate">{doc.fileName}</span>
                <a
                  href={doc.fileUrl}
                  download={doc.fileName}
                  className="ms-auto underline font-semibold shrink-0"
                >
                  Unduh Berkas
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">
                  Referensi / Nomor Dokumen
                </label>
                <input
                  type="text"
                  defaultValue={doc.referencePlaceholder}
                  onBlur={(e) => {
                    if (e.target.value !== doc.referencePlaceholder) {
                      void handleDocChange(doc.id, { referencePlaceholder: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">
                  Izin Akses Publik
                </label>
                <select
                  value={doc.visibility}
                  onChange={(e) => void handleDocChange(doc.id, { visibility: e.target.value as DocumentVisibility })}
                  className="w-full px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
                >
                  <option value="public_download">{t.legalityPage.visibilityLabels.public_download}</option>
                  <option value="view_only">{t.legalityPage.visibilityLabels.view_only}</option>
                  <option value="partner_request">{t.legalityPage.visibilityLabels.partner_request}</option>
                  <option value="private_admin">{t.legalityPage.visibilityLabels.private_admin}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">
                  Status Verifikasi
                </label>
                <select
                  value={doc.status}
                  onChange={(e) =>
                    void handleDocChange(doc.id, { status: e.target.value as DocumentVerificationStatus })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
                >
                  <option value="placeholder_demo">{t.legalityPage.statusLabels.placeholder_demo}</option>
                  <option value="pending_verification">{t.legalityPage.statusLabels.pending_verification}</option>
                  <option value="verified">{t.legalityPage.statusLabels.verified}</option>
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PartnerLeadsPanel() {
  const { lang, state, adminSession, updateInquiryStatus, deleteInquiry } = useApp();
  const canDelete = canRolePerform(adminSession?.role || 'editor', 'manage_legality');

  const [statusFilter, setStatusFilter] = useState<InquiryStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const leads = state.inquiries.filter((i) => {
    if (statusFilter !== 'all' && i.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return [i.companyName, i.fullName, i.city, i.country, i.email, i.productInterest]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#0B3027]">
            {lang === 'ar' ? 'الشركاء المحتملون وطلبات التعاون' : 'Calon Mitra Bisnis'} ({leads.length}/{state.inquiries.length})
          </h3>
          <p className="text-xs text-[#202522]/70 mt-0.5">
            {lang === 'ar'
              ? 'جميع الطلبات المرسلة من نموذج الشراكة بالموقع تظهر هنا تلقائياً.'
              : 'Seluruh pengajuan dari Formulir Kerja Sama di halaman utama tersimpan otomatis di backend.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 items-center">
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-[#0B3027]/45 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث بالشركة أو المدينة...' : 'Cari perusahaan, nama, kota...'}
              className="w-full ps-9 pe-3 py-2 text-xs bg-white border border-[#0B3027]/20 rounded-md"
            />
          </div>
          <select
            aria-label="Filter status calon mitra"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as InquiryStatus | 'all')}
            className="px-3 py-2 text-xs bg-white border border-[#0B3027]/20 rounded-md"
          >
            <option value="all">{lang === 'ar' ? 'جميع الحالات' : 'Semua Status'}</option>
            <option value="new">New / Baru</option>
            <option value="reviewing">Reviewing / Ditinjau</option>
            <option value="discussion">Discussion / Diskusi</option>
            <option value="negotiation">Negotiation / Negosiasi</option>
            <option value="completed">Completed / Selesai</option>
          </select>
        </div>
      </div>

      {leads.length === 0 ? (
        <div className="bg-white p-10 rounded-lg border border-[#0B3027]/12 text-center text-sm text-[#202522]/65">
          {lang === 'ar' ? 'لا توجد طلبات ضمن هذا التصنيف.' : 'Belum ada calon mitra pada filter ini.'}
        </div>
      ) : (
        <div className="space-y-4" data-testid="admin-leads-list">
          {leads.map((lead) => {
            const currentNotes = notesDraft[lead.id] ?? lead.internalNotes;
            return (
              <article
                key={lead.id}
                className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#946F2D] tabular-nums">
                      {lead.businessType} · {lead.partnershipType} · {formatShortDate(lead.createdAt, lang)}
                    </p>
                    <h4 className="font-display text-lg font-semibold text-[#0B3027] mt-0.5">
                      {lead.companyName}
                    </h4>
                    <p className="text-xs text-[#202522]/75">
                      {lead.fullName} — {lead.city}, {lead.country}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status ${lead.companyName}`}
                      value={lead.status}
                      onChange={(e) =>
                        void updateInquiryStatus(lead.id, e.target.value as InquiryStatus, currentNotes)
                      }
                      className="px-3 py-2 text-xs font-semibold bg-[#F8F5ED] border border-[#0B3027]/20 rounded-md text-[#0B3027]"
                    >
                      <option value="new">New / Baru</option>
                      <option value="reviewing">Reviewing / Ditinjau</option>
                      <option value="discussion">Discussion / Diskusi</option>
                      <option value="negotiation">Negotiation / Negosiasi</option>
                      <option value="completed">Completed / Selesai</option>
                    </select>
                    {canDelete && (
                      <button
                        type="button"
                        aria-label={`Hapus ${lead.companyName}`}
                        onClick={() => void deleteInquiry(lead.id)}
                        className="p-2 text-red-700 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-[#F8F5ED]/60 p-4 rounded-md">
                  <div>
                    <dt className="font-semibold text-[#0B3027]/70">Email</dt>
                    <dd className="text-[#202522] break-all">{lead.email}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#0B3027]/70">WhatsApp</dt>
                    <dd className="text-[#202522] tabular-nums" dir="ltr">{lead.whatsapp}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#0B3027]/70">Produk Diminati</dt>
                    <dd className="text-[#202522]">{lead.productInterest}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#0B3027]/70">Estimasi Pesanan</dt>
                    <dd className="text-[#202522]">{lead.estimatedOrder}</dd>
                  </div>
                </dl>

                {lead.message && (
                  <p className="text-sm text-[#202522]/85 leading-relaxed">
                    "{lead.message}"
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#0B3027]/10">
                  <input
                    type="text"
                    value={currentNotes}
                    onChange={(e) => setNotesDraft({ ...notesDraft, [lead.id]: e.target.value })}
                    placeholder={lang === 'ar' ? 'ملاحظات إدارية داخلية...' : 'Catatan internal tim bisnis...'}
                    className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => void updateInquiryStatus(lead.id, lead.status, currentNotes)}
                    className="px-4 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md"
                  >
                    {lang === 'ar' ? 'حفظ الملاحظة' : 'Simpan Catatan'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
