import React, { useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  FileWarning,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Plus,
  Save,
  ShieldAlert,
  Stamp,
  Table2,
  Trash2,
  Underline,
  Upload,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { fileToBase64 } from '../../../services/apiClient';
import type {
  AgreementBlock,
  AgreementBlockType,
  AgreementLanguageMode,
  AgreementStatus,
  CommercialAgreement,
  LineSpacing,
  TextAlignment,
} from '../../../types/site';
import {
  AGREEMENT_STATUS_LABELS,
  buildInitialBlocksFromFields,
  canRolePerform,
} from '../../../utils/agreementUtils';
import { formatShortDate } from '../../../utils/validators';
import { AgreementPreviewA4 } from './AgreementPreviewA4';

interface AgreementEditorProps {
  initialAgreement: CommercialAgreement | null;
  initialViewMode?: 'editor' | 'preview';
  onClose: () => void;
}

type EditorTab = 'fields' | 'document' | 'signed_doc' | 'history';

const ALL_STATUSES: AgreementStatus[] = [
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

function createEmptyDraft(actorName: string): CommercialAgreement {
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();
  return {
    id: '',
    classification: 'b2b_commercial',
    isPrivate: true,
    languageMode: 'bilingual',
    showLogo: true,
    status: 'draft',
    version: 1,
    title: 'PERJANJIAN KERJA SAMA PASOKAN BUKHUR KALIMANTAN',
    titleAr: 'اتفاقية تعاون تجاري لتوريد بخور كاليمانتان',
    agreementNumber: `BM/B2B/${new Date().getFullYear()}/001`,
    agreementDate: today,
    firstPartyName: 'BUKHUR MALANG',
    firstPartyIdentity: '[Isi Identitas Badan Usaha / Direktur Pihak Pertama]',
    firstPartyAddress: '[Alamat Resmi Perusahaan — Malang, Jawa Timur, Indonesia]',
    secondPartyName: '',
    secondPartyIdentity: '',
    secondPartyAddress: '',
    country: 'Arab Saudi',
    partnershipType: 'Kerja Sama Impor & Distribusi Grosir B2B',
    productDescription: '',
    orderQuantity: '',
    unitPrice: '',
    totalPrice: '',
    currency: 'SAR',
    paymentTerms: '',
    shippingTerms: '',
    shippingLocation: '',
    shippingSchedule: '',
    qualityTerms: '',
    packagingTerms: '',
    firstPartyRightsObligations: '',
    secondPartyRightsObligations: '',
    confidentiality: '',
    forceMajeure: '',
    disputeResolution: '',
    governingLaw: '',
    validityPeriod: '',
    additionalTerms: '',
    signatureFirstPartyName: '',
    signatureFirstPartyTitle: 'Direktur / Perwakilan Resmi',
    signatureSecondPartyName: '',
    signatureSecondPartyTitle: 'Authorized Representative',
    signaturePlaceDate: `Malang, ${today}`,
    blocks: [
      {
        id: `blk-art-1-${Date.now()}`,
        type: 'article',
        articleNumber: 'Pasal 1 / المادة ١',
        contentId: 'RUANG LINGKUP KERJA SAMA\nPara Pihak sepakat menjalin kerja sama pasokan Bukhur Kalimantan sesuai spesifikasi yang disepakati.',
        contentAr: 'نطاق التعاون\n[أدخل الصياغة القانونية العربية يدوياً بعد المراجعة البشرية]',
        align: 'justify',
        spacing: 'normal',
      },
      {
        id: `blk-sig-${Date.now()}`,
        type: 'signature',
        contentId: 'Demikian Perjanjian Kerja Sama ini dibuat dan ditandatangani oleh perwakilan sah Para Pihak.',
        contentAr: 'حُررت هذه الاتفاقية ووُقّعت من قِبل الممثلين المفوضين عن الطرفين.',
        align: 'center',
        spacing: 'normal',
      },
    ],
    humanLegalReviewed: false,
    signedDocument: null,
    revisions: [],
    createdAt: now,
    updatedAt: now,
    createdBy: actorName,
  };
}

export function AgreementEditor({ initialAgreement, initialViewMode = 'editor', onClose }: AgreementEditorProps) {
  const {
    lang,
    adminSession,
    createAgreement,
    updateAgreement,
    uploadSignedAgreementDocument,
    downloadSignedAgreementDocument,
    notifySuccess,
    notifyError,
  } = useApp();

  const role = adminSession?.role || 'editor';
  const canApprove = canRolePerform(role, 'approve_agreement');

  const [draft, setDraft] = useState<CommercialAgreement>(() =>
    initialAgreement ? structuredClone(initialAgreement) : createEmptyDraft(adminSession?.name || 'Admin')
  );
  const [viewMode, setViewMode] = useState<'editor' | 'preview'>(initialViewMode);
  const [activeTab, setActiveTab] = useState<EditorTab>('fields');
  const [saving, setSaving] = useState(false);
  const [uploadingSigned, setUploadingSigned] = useState(false);
  const [signedDateNote, setSignedDateNote] = useState(() => new Date().toISOString().slice(0, 10));

  const setField = <K extends keyof CommercialAgreement>(key: K, value: CommercialAgreement[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const persistAgreement = async (overridePatch?: Partial<CommercialAgreement>): Promise<CommercialAgreement | null> => {
    const payload: CommercialAgreement = { ...draft, ...(overridePatch || {}) };
    if (!payload.title.trim()) {
      notifyError('Judul perjanjian wajib diisi sebelum menyimpan.');
      return null;
    }

    setSaving(true);
    try {
      let saved: CommercialAgreement;
      if (!payload.id) {
        saved = await createAgreement(payload);
      } else {
        saved = await updateAgreement(payload.id, payload);
      }
      setDraft(saved);
      return saved;
    } catch {
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateBlocksFrom28Fields = () => {
    const generated = buildInitialBlocksFromFields(draft);
    setDraft((prev) => ({ ...prev, blocks: generated }));
    setActiveTab('document');
    notifySuccess('Pasal & tabel disusun dari 28 kolom data. Silakan tinjau dan lengkapi redaksi hukum secara manual.');
  };

  const addBlock = (type: AgreementBlockType) => {
    const articleCount = draft.blocks.filter((b) => b.type === 'article').length + 1;
    const base: AgreementBlock = {
      id: `blk-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      articleNumber: type === 'article' ? `Pasal ${articleCount} / المادة ${articleCount}` : undefined,
      contentId:
        type === 'heading'
          ? 'JUDUL BAGIAN BARU'
          : type === 'article'
            ? `JUDUL PASAL ${articleCount}\nTulis isi pasal secara manual di sini.`
            : type === 'list'
              ? 'Daftar Ketentuan:'
              : type === 'table'
                ? 'Tabel Rincian Komersial'
                : type === 'signature'
                  ? 'Demikian Perjanjian Kerja Sama ini dibuat dan ditandatangani oleh perwakilan sah Para Pihak.'
                  : 'Tulis paragraf ketentuan di sini.',
      contentAr:
        type === 'heading'
          ? 'عنوان قسم جديد'
          : type === 'article'
            ? `عنوان المادة ${articleCount}\nأدخل نص المادة القانونية يدوياً بعد المراجعة.`
            : type === 'list'
              ? 'قائمة الشروط:'
              : type === 'table'
                ? 'جدول التفاصيل التجارية'
                : type === 'signature'
                  ? 'حُررت هذه الاتفاقية ووُقّعت من قِبل الممثلين المفوضين عن الطرفين.'
                  : 'أدخل نص الفقرة هنا.',
      listStyle: type === 'list' ? 'numbered' : undefined,
      itemsId: type === 'list' ? ['Poin ketentuan pertama', 'Poin ketentuan kedua'] : undefined,
      itemsAr: type === 'list' ? ['البند الأول', 'البند الثاني'] : undefined,
      tableHeaders: type === 'table' ? ['Item / Produk', 'Spesifikasi', 'Jumlah', 'Nilai'] : undefined,
      tableRows: type === 'table' ? [['Bukhur Kalimantan', 'Grade Super', '-', '-']] : undefined,
      align: type === 'heading' || type === 'signature' ? 'center' : 'justify',
      spacing: 'normal',
    };
    setDraft((prev) => ({ ...prev, blocks: [...prev.blocks, base] }));
  };

  const updateBlock = (id: string, patch: Partial<AgreementBlock>) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.blocks.length) return;
    const next = [...draft.blocks];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setDraft((prev) => ({ ...prev, blocks: next }));
  };

  const removeBlock = (id: string) => {
    setDraft((prev) => ({ ...prev, blocks: prev.blocks.filter((b) => b.id !== id) }));
  };

  const renumberArticles = () => {
    let n = 1;
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.type !== 'article') return b;
        const current = n++;
        return { ...b, articleNumber: `Pasal ${current} / المادة ${current}` };
      }),
    }));
    notifySuccess('Penomoran pasal diperbarui berurutan.');
  };

  const wrapSelectionSyntax = (blockId: string, field: 'contentId' | 'contentAr', marker: '**' | '*' | '__') => {
    const el = document.getElementById(`block-${blockId}-${field}`) as HTMLTextAreaElement | null;
    const block = draft.blocks.find((b) => b.id === blockId);
    if (!block) return;
    const currentText = block[field] || '';
    if (el && el.selectionStart !== el.selectionEnd) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = currentText.slice(start, end);
      const next = `${currentText.slice(0, start)}${marker}${selected}${marker}${currentText.slice(end)}`;
      updateBlock(blockId, { [field]: next });
    } else {
      // Toggle whole-block formatting when no selection range is active
      if (marker === '**') updateBlock(blockId, { bold: !block.bold });
      if (marker === '*') updateBlock(blockId, { italic: !block.italic });
      if (marker === '__') updateBlock(blockId, { underline: !block.underline });
    }
  };

  const handleUploadSignedFinal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    let targetAgreement = draft;
    if (!targetAgreement.id) {
      const created = await persistAgreement();
      if (!created) {
        e.target.value = '';
        return;
      }
      targetAgreement = created;
    }

    setUploadingSigned(true);
    try {
      const base64Data = await fileToBase64(file);
      const updated = await uploadSignedAgreementDocument(targetAgreement.id, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
        signedDateNote,
      });
      setDraft(updated);
    } finally {
      setUploadingSigned(false);
      e.target.value = '';
    }
  };

  if (viewMode === 'preview') {
    return (
      <AgreementPreviewA4
        agreement={draft}
        canApprove={canApprove}
        saving={saving}
        onBackToEditor={() => setViewMode('editor')}
        onSaveDraft={async () => {
          await persistAgreement();
        }}
        onApproveInternal={async () => {
          await persistAgreement({ status: 'internally_approved' });
        }}
        onArchive={async () => {
          await persistAgreement({ status: 'archived' });
        }}
        onNotifyPdfDownloaded={() =>
          notifySuccess(
            'PDF A4 (Bahasa Indonesia & Arab RTL) berhasil dibuat dan diunduh.'
          )
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="bg-white rounded-lg border border-[#0B3027]/12 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B3027] border border-[#0B3027]/20 rounded-md hover:bg-[#F8F5ED]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Daftar Perjanjian</span>
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#946F2D]">
              {draft.id ? `Versi v${draft.version} · ${AGREEMENT_STATUS_LABELS[draft.status].id}` : 'Perjanjian Baru (Belum Disimpan)'}
            </p>
            <h3 className="font-display text-lg font-semibold text-[#0B3027] truncate">
              {draft.title || 'Perjanjian Kerja Sama Baru'}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A]"
          >
            <Eye className="w-4 h-4" />
            <span>LIHAT PRATINJAU PERJANJIAN</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void persistAgreement()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#C6A15B]" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perjanjian'}</span>
          </button>
        </div>
      </div>

      {/* Mode, Language, Status & Legal Review Bar */}
      <div className="bg-white rounded-lg border border-[#0B3027]/12 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">Bahasa Dokumen Perjanjian</label>
          <select
            aria-label="Bahasa Dokumen Perjanjian"
            value={draft.languageMode}
            onChange={(e) => setField('languageMode', e.target.value as AgreementLanguageMode)}
            className="w-full px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
          >
            <option value="id">Bahasa Indonesia</option>
            <option value="ar">Bahasa Arab (RTL)</option>
            <option value="bilingual">Indonesia & Arab Sekaligus</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">Status Perjanjian (9 Tahap)</label>
          <select
            aria-label="Status Perjanjian"
            value={draft.status}
            onChange={(e) => setField('status', e.target.value as AgreementStatus)}
            className="w-full px-3 py-2 text-xs font-semibold bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md text-[#0B3027]"
          >
            {ALL_STATUSES.map((st) => {
              const restrictedForEditor =
                !canApprove && ['internally_approved', 'signed', 'completed', 'cancelled', 'archived'].includes(st);
              const needsSignedFile = st === 'signed' && !draft.signedDocument;
              return (
                <option key={st} value={st} disabled={restrictedForEditor || needsSignedFile}>
                  {AGREEMENT_STATUS_LABELS[st].id}
                  {needsSignedFile ? ' (Unggah dokumen final terlebih dahulu)' : ''}
                </option>
              );
            })}
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027] py-2">
          <input
            type="checkbox"
            checked={draft.showLogo}
            onChange={(e) => setField('showLogo', e.target.checked)}
          />
          <span>Tampilkan Logo BUKHUR MALANG di A4</span>
        </label>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027] py-2">
          <input
            type="checkbox"
            checked={draft.humanLegalReviewed}
            onChange={(e) => setField('humanLegalReviewed', e.target.checked)}
          />
          <span>Diperiksa manusia (tanpa terjemahan hukum otomatis)</span>
        </label>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#0B3027]/15 pb-3">
        {[
          { id: 'fields' as EditorTab, label: 'A. Data Perjanjian (28 Kolom)', icon: FileText },
          { id: 'document' as EditorTab, label: `B. Editor Dokumen & Pasal (${draft.blocks.length})`, icon: Pilcrow },
          { id: 'signed_doc' as EditorTab, label: 'C. Dokumen Final Bertanda Tangan', icon: Stamp },
          { id: 'history' as EditorTab, label: `D. Riwayat Perubahan (${draft.revisions.length})`, icon: Clock },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                active
                  ? 'bg-[#0B3027] text-[#DCC18A]'
                  : 'bg-white text-[#0B3027] border border-[#0B3027]/15 hover:bg-[#F8F5ED]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB A: 28 STRUCTURED FIELDS */}
      {activeTab === 'fields' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-950 max-w-2xl">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p>
                <strong>Prinsip Hukum & Akurasi:</strong> Jangan menerjemahkan isi hukum secara otomatis tanpa pemeriksaan manusia. Isi 28 kolom utama di bawah, lalu gunakan tombol <em>Susun Pasal ke Editor</em> untuk memindahkan draf awal ke Editor Dokumen Manual.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateBlocksFrom28Fields}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31]"
            >
              <Wand2 className="w-3.5 h-3.5 text-[#C6A15B]" />
              <span>Susun Pasal ke Editor dari 28 Kolom</span>
            </button>
          </div>

          {/* Group 1: Identitas Dokumen (Fields 1-3) */}
          <section className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-4">
            <h4 className="font-display text-base font-semibold text-[#0B3027] border-b border-[#0B3027]/10 pb-2">
              1–3. Judul, Nomor & Tanggal Perjanjian
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="agr-title" className="block text-xs font-semibold text-[#0B3027] mb-1">
                  1. Judul Perjanjian (Indonesia) *
                </label>
                <input
                  id="agr-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setField('title', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="agr-titleAr" className="block text-xs font-semibold text-[#0B3027] mb-1">
                  1b. Judul Perjanjian (Arab / العنوان)
                </label>
                <input
                  id="agr-titleAr"
                  type="text"
                  dir="rtl"
                  value={draft.titleAr}
                  onChange={(e) => setField('titleAr', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
                />
              </div>
              <div>
                <label htmlFor="agr-number" className="block text-xs font-semibold text-[#0B3027] mb-1">
                  2. Nomor Perjanjian
                </label>
                <input
                  id="agr-number"
                  type="text"
                  value={draft.agreementNumber}
                  onChange={(e) => setField('agreementNumber', e.target.value)}
                  placeholder="Contoh: BM/B2B/2026/001"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="agr-date" className="block text-xs font-semibold text-[#0B3027] mb-1">
                  3. Tanggal Perjanjian
                </label>
                <input
                  id="agr-date"
                  type="date"
                  value={draft.agreementDate}
                  onChange={(e) => setField('agreementDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* Group 2: Para Pihak & Wilayah (Fields 4-8) */}
          <section className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-4">
            <h4 className="font-display text-base font-semibold text-[#0B3027] border-b border-[#0B3027]/10 pb-2">
              4–8. Identitas Para Pihak, Alamat, Negara & Jenis Kerja Sama
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  4a. Nama Pihak Pertama
                </label>
                <input
                  type="text"
                  value={draft.firstPartyName}
                  onChange={(e) => setField('firstPartyName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  5a. Nama Pihak Kedua (Mitra Bisnis)
                </label>
                <input
                  id="agr-secondPartyName"
                  type="text"
                  value={draft.secondPartyName}
                  onChange={(e) => setField('secondPartyName', e.target.value)}
                  placeholder="Contoh: Al-Haramain Oud Trading Co."
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  4b. Identitas Lengkap Pihak Pertama (Badan Usaha / NIB / Perwakilan)
                </label>
                <textarea
                  rows={2}
                  value={draft.firstPartyIdentity}
                  onChange={(e) => setField('firstPartyIdentity', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  5b. Identitas Lengkap Pihak Kedua (Commercial Registration / Perwakilan)
                </label>
                <textarea
                  rows={2}
                  value={draft.secondPartyIdentity}
                  onChange={(e) => setField('secondPartyIdentity', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  6a. Alamat Pihak Pertama
                </label>
                <textarea
                  rows={2}
                  value={draft.firstPartyAddress}
                  onChange={(e) => setField('firstPartyAddress', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  6b. Alamat Pihak Kedua
                </label>
                <textarea
                  rows={2}
                  value={draft.secondPartyAddress}
                  onChange={(e) => setField('secondPartyAddress', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">7. Negara</label>
                <input
                  type="text"
                  value={draft.country}
                  onChange={(e) => setField('country', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">8. Jenis Kerja Sama</label>
                <input
                  type="text"
                  value={draft.partnershipType}
                  onChange={(e) => setField('partnershipType', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* Group 3: Produk, Harga & Pembayaran (Fields 9-14) */}
          <section className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-4">
            <h4 className="font-display text-base font-semibold text-[#0B3027] border-b border-[#0B3027]/10 pb-2">
              9–14. Deskripsi Produk, Jumlah, Harga, Mata Uang & Pembayaran
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">9. Deskripsi Produk</label>
                <textarea
                  rows={2}
                  value={draft.productDescription}
                  onChange={(e) => setField('productDescription', e.target.value)}
                  placeholder="Contoh: Bukhur Kalimantan Royal Grade (BM-KLM-001) & Oud Chips Super"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">10. Jumlah Pesanan</label>
                <input
                  type="text"
                  value={draft.orderQuantity}
                  onChange={(e) => setField('orderQuantity', e.target.value)}
                  placeholder="Contoh: 50 kg"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">11. Harga Satuan</label>
                <input
                  type="text"
                  value={draft.unitPrice}
                  onChange={(e) => setField('unitPrice', e.target.value)}
                  placeholder="Contoh: 1.250 / kg"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">12. Harga Total</label>
                <input
                  type="text"
                  value={draft.totalPrice}
                  onChange={(e) => setField('totalPrice', e.target.value)}
                  placeholder="Contoh: 62.500"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">13. Mata Uang</label>
                <select
                  value={draft.currency}
                  onChange={(e) => setField('currency', e.target.value as 'SAR' | 'USD' | 'IDR')}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                >
                  <option value="SAR">SAR (Saudi Riyal)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="IDR">IDR (Rupiah Indonesia)</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">14. Ketentuan Pembayaran</label>
                <textarea
                  rows={2}
                  value={draft.paymentTerms}
                  onChange={(e) => setField('paymentTerms', e.target.value)}
                  placeholder="Contoh: 40% uang muka via T/T, 60% sebelum pengiriman setelah inspeksi."
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* Group 4: Pengiriman, Kualitas & Pengemasan (Fields 15-19) */}
          <section className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-4">
            <h4 className="font-display text-base font-semibold text-[#0B3027] border-b border-[#0B3027]/10 pb-2">
              15–19. Pengiriman, Kualitas & Pengemasan
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">15. Ketentuan Pengiriman</label>
                <input
                  type="text"
                  value={draft.shippingTerms}
                  onChange={(e) => setField('shippingTerms', e.target.value)}
                  placeholder="Contoh: CIF Jeddah / Air Cargo Riyadh"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">16. Lokasi Pengiriman</label>
                <input
                  type="text"
                  value={draft.shippingLocation}
                  onChange={(e) => setField('shippingLocation', e.target.value)}
                  placeholder="Contoh: Riyadh / Makkah / Madinah, Arab Saudi"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">17. Jadwal Pengiriman</label>
                <input
                  type="text"
                  value={draft.shippingSchedule}
                  onChange={(e) => setField('shippingSchedule', e.target.value)}
                  placeholder="Contoh: 14 hari kerja sejak konfirmasi uang muka diterima"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">18. Ketentuan Kualitas</label>
                <textarea
                  rows={2}
                  value={draft.qualityTerms}
                  onChange={(e) => setField('qualityTerms', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">19. Ketentuan Pengemasan</label>
                <textarea
                  rows={2}
                  value={draft.packagingTerms}
                  onChange={(e) => setField('packagingTerms', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* Group 5: Hak, Kewajiban & Klausul Hukum (Fields 20-27) */}
          <section className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-4">
            <h4 className="font-display text-base font-semibold text-[#0B3027] border-b border-[#0B3027]/10 pb-2">
              20–27. Hak & Kewajiban, Kerahasiaan, Keadaan Kahar & Hukum Berlaku
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  20. Hak dan Kewajiban Pihak Pertama
                </label>
                <textarea
                  rows={3}
                  value={draft.firstPartyRightsObligations}
                  onChange={(e) => setField('firstPartyRightsObligations', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  21. Hak dan Kewajiban Pihak Kedua
                </label>
                <textarea
                  rows={3}
                  value={draft.secondPartyRightsObligations}
                  onChange={(e) => setField('secondPartyRightsObligations', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">22. Kerahasiaan</label>
                <textarea
                  rows={2}
                  value={draft.confidentiality}
                  onChange={(e) => setField('confidentiality', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">23. Keadaan Kahar (Force Majeure)</label>
                <textarea
                  rows={2}
                  value={draft.forceMajeure}
                  onChange={(e) => setField('forceMajeure', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">24. Penyelesaian Perselisihan</label>
                <textarea
                  rows={2}
                  value={draft.disputeResolution}
                  onChange={(e) => setField('disputeResolution', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">25. Hukum yang Berlaku</label>
                <textarea
                  rows={2}
                  value={draft.governingLaw}
                  onChange={(e) => setField('governingLaw', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">26. Masa Berlaku</label>
                <input
                  type="text"
                  value={draft.validityPeriod}
                  onChange={(e) => setField('validityPeriod', e.target.value)}
                  placeholder="Contoh: 12 bulan sejak tanggal penandatanganan"
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">27. Ketentuan Tambahan</label>
                <textarea
                  rows={2}
                  value={draft.additionalTerms}
                  onChange={(e) => setField('additionalTerms', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* Group 6: Kolom Tanda Tangan (Field 28) */}
          <section className="bg-white p-5 rounded-lg border border-[#0B3027]/12 space-y-4">
            <h4 className="font-display text-base font-semibold text-[#0B3027] border-b border-[#0B3027]/10 pb-2">
              28. Kolom Tanda Tangan Para Pihak
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">Nama Penanda Tangan Pihak Pertama</label>
                <input
                  type="text"
                  value={draft.signatureFirstPartyName}
                  onChange={(e) => setField('signatureFirstPartyName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">Jabatan Pihak Pertama</label>
                <input
                  type="text"
                  value={draft.signatureFirstPartyTitle}
                  onChange={(e) => setField('signatureFirstPartyTitle', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">Tempat & Tanggal Tanda Tangan</label>
                <input
                  type="text"
                  value={draft.signaturePlaceDate}
                  onChange={(e) => setField('signaturePlaceDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">Nama Penanda Tangan Pihak Kedua</label>
                <input
                  type="text"
                  value={draft.signatureSecondPartyName}
                  onChange={(e) => setField('signatureSecondPartyName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">Jabatan Pihak Kedua</label>
                <input
                  type="text"
                  value={draft.signatureSecondPartyTitle}
                  onChange={(e) => setField('signatureSecondPartyTitle', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB B: MANUAL RICH DOCUMENT EDITOR */}
      {activeTab === 'document' && (
        <div className="space-y-4">
          {/* Block Insert Ribbon */}
          <div className="bg-white p-4 rounded-lg border border-[#0B3027]/12 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#0B3027] me-1">Sisipkan Blok:</span>
              <button
                type="button"
                onClick={() => addBlock('article')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded hover:bg-[#123D31]"
              >
                <Plus className="w-3.5 h-3.5 text-[#C6A15B]" /> Pasal Bernomor
              </button>
              <button
                type="button"
                onClick={() => addBlock('heading')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
              >
                <Heading2 className="w-3.5 h-3.5" /> Judul
              </button>
              <button
                type="button"
                onClick={() => addBlock('paragraph')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
              >
                <Pilcrow className="w-3.5 h-3.5" /> Paragraf
              </button>
              <button
                type="button"
                onClick={() => addBlock('list')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
              >
                <List className="w-3.5 h-3.5" /> Daftar
              </button>
              <button
                type="button"
                onClick={() => addBlock('table')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
              >
                <Table2 className="w-3.5 h-3.5" /> Tabel
              </button>
              <button
                type="button"
                onClick={() => addBlock('signature')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
              >
                <Stamp className="w-3.5 h-3.5" /> Kolom Tanda Tangan
              </button>
            </div>

            <button
              type="button"
              onClick={renumberArticles}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#946F2D] border border-[#C6A15B]/50 rounded hover:bg-[#F8F5ED]"
            >
              <ListOrdered className="w-3.5 h-3.5" /> Urutkan Nomor Pasal
            </button>
          </div>

          {/* Blocks Stack */}
          <div className="space-y-4">
            {draft.blocks.map((block, index) => (
              <div key={block.id} className="bg-white rounded-lg border border-[#0B3027]/15 overflow-hidden">
                {/* Per-Block Rich Formatting Toolbar */}
                <div className="bg-[#F8F5ED] border-b border-[#0B3027]/10 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#0B3027] me-2">
                      {block.type === 'article'
                        ? 'Pasal'
                        : block.type === 'heading'
                          ? 'Judul'
                          : block.type === 'list'
                            ? 'Daftar'
                            : block.type === 'table'
                              ? 'Tabel'
                              : block.type === 'signature'
                                ? 'Tanda Tangan'
                                : 'Paragraf'}
                    </span>

                    {/* Bold / Italic / Underline */}
                    <button
                      type="button"
                      title="Tebal (**teks** atau seluruh blok)"
                      onClick={() => wrapSelectionSyntax(block.id, draft.languageMode === 'ar' ? 'contentAr' : 'contentId', '**')}
                      className={`p-1.5 rounded border text-xs ${block.bold ? 'bg-[#0B3027] text-white border-[#0B3027]' : 'bg-white border-[#0B3027]/15 text-[#0B3027]'}`}
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Miring (*teks* atau seluruh blok)"
                      onClick={() => wrapSelectionSyntax(block.id, draft.languageMode === 'ar' ? 'contentAr' : 'contentId', '*')}
                      className={`p-1.5 rounded border text-xs ${block.italic ? 'bg-[#0B3027] text-white border-[#0B3027]' : 'bg-white border-[#0B3027]/15 text-[#0B3027]'}`}
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Garis bawah (__teks__ atau seluruh blok)"
                      onClick={() => wrapSelectionSyntax(block.id, draft.languageMode === 'ar' ? 'contentAr' : 'contentId', '__')}
                      className={`p-1.5 rounded border text-xs ${block.underline ? 'bg-[#0B3027] text-white border-[#0B3027]' : 'bg-white border-[#0B3027]/15 text-[#0B3027]'}`}
                    >
                      <Underline className="w-3.5 h-3.5" />
                    </button>

                    <span className="h-4 w-px bg-[#0B3027]/15 mx-1" />

                    {/* Alignment */}
                    {(
                      [
                        { a: 'left', icon: AlignLeft, label: 'Rata Kiri' },
                        { a: 'center', icon: AlignCenter, label: 'Tengah' },
                        { a: 'right', icon: AlignRight, label: 'Rata Kanan' },
                        { a: 'justify', icon: AlignJustify, label: 'Rata Kiri-Kanan' },
                      ] as Array<{ a: TextAlignment; icon: React.ComponentType<{ className?: string }>; label: string }>
                    ).map(({ a, icon: AlignIcon, label }) => (
                      <button
                        key={a}
                        type="button"
                        title={label}
                        onClick={() => updateBlock(block.id, { align: a })}
                        className={`p-1.5 rounded border ${block.align === a ? 'bg-[#0B3027] text-white border-[#0B3027]' : 'bg-white border-[#0B3027]/15 text-[#0B3027]'}`}
                      >
                        <AlignIcon className="w-3.5 h-3.5" />
                      </button>
                    ))}

                    {/* Line Spacing */}
                    <select
                      aria-label="Spasi baris"
                      value={block.spacing}
                      onChange={(e) => updateBlock(block.id, { spacing: e.target.value as LineSpacing })}
                      className="ms-1 px-2 py-1 text-[11px] bg-white border border-[#0B3027]/20 rounded"
                    >
                      <option value="compact">Spasi Rapat</option>
                      <option value="normal">Spasi Normal</option>
                      <option value="relaxed">Spasi Lega</option>
                    </select>
                  </div>

                  {/* Move / Delete Block */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveBlock(index, -1)}
                      disabled={index === 0}
                      aria-label="Geser ke atas"
                      className="p-1.5 text-[#0B3027] hover:bg-white rounded disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBlock(index, 1)}
                      disabled={index === draft.blocks.length - 1}
                      aria-label="Geser ke bawah"
                      className="p-1.5 text-[#0B3027] hover:bg-white rounded disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(block.id)}
                      aria-label="Hapus blok"
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Block Editor Content */}
                <div className="p-4 space-y-3">
                  {block.type === 'article' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">Nomor Pasal</label>
                      <input
                        type="text"
                        value={block.articleNumber || ''}
                        onChange={(e) => updateBlock(block.id, { articleNumber: e.target.value })}
                        className="w-full sm:w-72 px-3 py-1.5 text-xs font-semibold bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded"
                      />
                    </div>
                  )}

                  {block.type === 'table' ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {draft.languageMode !== 'ar' && (
                          <input
                            type="text"
                            value={block.contentId}
                            onChange={(e) => updateBlock(block.id, { contentId: e.target.value })}
                            placeholder="Judul Tabel (Indonesia)"
                            className="px-3 py-1.5 text-xs bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded"
                          />
                        )}
                        {draft.languageMode !== 'id' && (
                          <input
                            type="text"
                            dir="rtl"
                            value={block.contentAr}
                            onChange={(e) => updateBlock(block.id, { contentAr: e.target.value })}
                            placeholder="عنوان الجدول (العربية)"
                            className="px-3 py-1.5 text-xs bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded font-arabic"
                          />
                        )}
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-xs">
                          <thead>
                            <tr>
                              {(block.tableHeaders || []).map((header, colIdx) => (
                                <th key={colIdx} className="p-1 border border-[#0B3027]/15 bg-[#F8F5ED]">
                                  <input
                                    type="text"
                                    value={header}
                                    onChange={(e) => {
                                      const nextHeaders = [...(block.tableHeaders || [])];
                                      nextHeaders[colIdx] = e.target.value;
                                      updateBlock(block.id, { tableHeaders: nextHeaders });
                                    }}
                                    className="w-full px-2 py-1 text-xs font-semibold bg-white border border-[#0B3027]/15 rounded"
                                  />
                                </th>
                              ))}
                              <th className="w-8" />
                            </tr>
                          </thead>
                          <tbody>
                            {(block.tableRows || []).map((row, rowIdx) => (
                              <tr key={rowIdx}>
                                {row.map((cell, colIdx) => (
                                  <td key={colIdx} className="p-1 border border-[#0B3027]/15">
                                    <input
                                      type="text"
                                      value={cell}
                                      onChange={(e) => {
                                        const nextRows = (block.tableRows || []).map((r) => [...r]);
                                        nextRows[rowIdx][colIdx] = e.target.value;
                                        updateBlock(block.id, { tableRows: nextRows });
                                      }}
                                      className="w-full px-2 py-1 text-xs bg-white border border-[#0B3027]/10 rounded"
                                    />
                                  </td>
                                ))}
                                <td className="p-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextRows = (block.tableRows || []).filter((_, i) => i !== rowIdx);
                                      updateBlock(block.id, { tableRows: nextRows });
                                    }}
                                    className="p-1 text-red-700 hover:bg-red-50 rounded"
                                    aria-label="Hapus baris"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const cols = (block.tableHeaders || []).length || 3;
                            updateBlock(block.id, {
                              tableRows: [...(block.tableRows || []), Array(cols).fill('')],
                            });
                          }}
                          className="px-3 py-1 text-xs font-semibold border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
                        >
                          + Tambah Baris
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateBlock(block.id, {
                              tableHeaders: [...(block.tableHeaders || []), 'Kolom Baru'],
                              tableRows: (block.tableRows || []).map((r) => [...r, '']),
                            });
                          }}
                          className="px-3 py-1 text-xs font-semibold border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
                        >
                          + Tambah Kolom
                        </button>
                      </div>
                    </div>
                  ) : block.type === 'list' ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <label className="text-xs font-semibold text-[#0B3027]">Gaya Daftar:</label>
                        <select
                          value={block.listStyle || 'numbered'}
                          onChange={(e) =>
                            updateBlock(block.id, { listStyle: e.target.value as 'bullet' | 'numbered' })
                          }
                          className="px-2.5 py-1 text-xs bg-[#F8F5ED] border border-[#0B3027]/20 rounded"
                        >
                          <option value="numbered">Bernomor (1, 2, 3)</option>
                          <option value="bullet">Poin Bullet (•)</option>
                        </select>
                      </div>
                      <div className={draft.languageMode === 'bilingual' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''}>
                        {draft.languageMode !== 'ar' && (
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-semibold text-[#0B3027]">
                              Daftar Poin Indonesia (satu baris = satu poin)
                            </label>
                            <textarea
                              rows={4}
                              value={(block.itemsId || []).join('\n')}
                              onChange={(e) => updateBlock(block.id, { itemsId: e.target.value.split('\n') })}
                              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                            />
                          </div>
                        )}
                        {draft.languageMode !== 'id' && (
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-semibold text-[#0B3027]">
                              قائمة البنود العربية (كل سطر يمثل بنداً)
                            </label>
                            <textarea
                              rows={4}
                              dir="rtl"
                              value={(block.itemsAr || []).join('\n')}
                              onChange={(e) => updateBlock(block.id, { itemsAr: e.target.value.split('\n') })}
                              className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className={draft.languageMode === 'bilingual' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''}>
                      {draft.languageMode !== 'ar' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">
                            Isi Bahasa Indonesia (tip: gunakan **tebal**, *miring*, __garis bawah__)
                          </label>
                          <textarea
                            id={`block-${block.id}-contentId`}
                            rows={block.type === 'heading' ? 2 : 4}
                            value={block.contentId}
                            onChange={(e) => updateBlock(block.id, { contentId: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md"
                          />
                        </div>
                      )}
                      {draft.languageMode !== 'id' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-[#0B3027] mb-1">
                            النص العربي (تخطيط RTL يمين إلى يسار)
                          </label>
                          <textarea
                            id={`block-${block.id}-contentAr`}
                            rows={block.type === 'heading' ? 2 : 4}
                            dir="rtl"
                            value={block.contentAr}
                            onChange={(e) => updateBlock(block.id, { contentAr: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/60 border border-[#0B3027]/15 rounded-md font-arabic"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB C: PRIVATE SIGNED FINAL DOCUMENT UPLOAD */}
      {activeTab === 'signed_doc' && (
        <div className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-5">
          <div className="p-4 rounded-md bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs text-amber-950">
            <FileWarning className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Persetujuan Internal Tidak Menjadikan Perjanjian Sah Secara Hukum</p>
              <p className="leading-relaxed">
                Status <strong>Ditandatangani</strong> hanya aktif setelah Admin/Super Admin mengunggah salinan dokumen final yang telah ditandatangani secara sah oleh kedua belah pihak. Berkas ini disimpan di penyimpanan privat terisolasi dan <strong>tidak dapat dilihat atau diakses pengunjung website publik</strong>.
              </p>
            </div>
          </div>

          {draft.signedDocument ? (
            <div className="p-5 rounded-lg bg-[#F8F5ED] border border-[#C6A15B]/55 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3027]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Dokumen Final Bertanda Tangan Tersimpan Aman (Privat)</span>
                </p>
                <p className="text-sm font-semibold text-[#0B3027]">{draft.signedDocument.fileName}</p>
                <p className="text-xs text-[#202522]/70 tabular-nums">
                  Diunggah oleh {draft.signedDocument.uploadedBy} · Tanggal tanda tangan:{' '}
                  {draft.signedDocument.signedDateNote} · {(draft.signedDocument.sizeBytes / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void downloadSignedAgreementDocument(draft.id, draft.signedDocument!.fileName)
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31]"
              >
                <Download className="w-4 h-4 text-[#C6A15B]" />
                <span>Unduh Dokumen Final (Terautentikasi)</span>
              </button>
            </div>
          ) : (
            <p className="text-sm text-[#202522]/75">
              Belum ada dokumen final bertanda tangan yang diunggah untuk perjanjian ini.
            </p>
          )}

          {canApprove ? (
            <div className="pt-4 border-t border-[#0B3027]/10 flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B3027] mb-1">
                  Catatan Tanggal Penandatanganan
                </label>
                <input
                  type="date"
                  value={signedDateNote}
                  onChange={(e) => setSignedDateNote(e.target.value)}
                  className="px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
                />
              </div>

              <label className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md cursor-pointer hover:bg-[#123D31]">
                <Upload className="w-4 h-4 text-[#C6A15B]" />
                <span>
                  {uploadingSigned
                    ? 'Mengunggah ke Arsip Privat...'
                    : draft.signedDocument
                      ? 'Ganti Dokumen Final (PDF/JPG/PNG)'
                      : 'Unggah Dokumen Final Bertanda Tangan (PDF/JPG/PNG)'}
                </span>
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  className="hidden"
                  onChange={handleUploadSignedFinal}
                  disabled={uploadingSigned}
                />
              </label>
            </div>
          ) : (
            <p className="text-xs text-[#946F2D] font-medium">
              Hanya peran Admin atau Super Admin yang dapat mengunggah dokumen final bertanda tangan.
            </p>
          )}
        </div>
      )}

      {/* TAB D: REVISION HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-lg border border-[#0B3027]/12 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#0B3027]/10">
            <h4 className="font-display text-base font-semibold text-[#0B3027]">
              Riwayat Perubahan Dokumen ({draft.revisions.length} Versi)
            </h4>
          </div>
          {draft.revisions.length === 0 ? (
            <p className="p-6 text-sm text-[#202522]/65">
              Simpan perjanjian terlebih dahulu untuk mulai mencatat riwayat versi secara otomatis.
            </p>
          ) : (
            <div className="divide-y divide-[#0B3027]/10">
              {draft.revisions.map((rev) => (
                <div key={rev.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 text-[11px] font-bold bg-[#0B3027] text-[#DCC18A] rounded tabular-nums">
                        v{rev.version}
                      </span>
                      <span className="text-xs font-semibold text-[#0B3027]">{rev.changedBy}</span>
                      <span className="text-[11px] text-[#946F2D] font-medium">
                        · Status: {AGREEMENT_STATUS_LABELS[rev.statusAtRevision].id}
                      </span>
                    </div>
                    <p className="text-xs text-[#202522]/80">
                      Bagian diubah: <strong>{rev.changedSections.join(', ')}</strong>
                    </p>
                  </div>
                  <span className="text-xs text-[#202522]/60 tabular-nums whitespace-nowrap">
                    {formatShortDate(rev.changedAt, lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
