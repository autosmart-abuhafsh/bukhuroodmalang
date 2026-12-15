import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileSignature,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type { AgreementStatus, CommercialAgreement } from '../../../types/site';
import {
  AGREEMENT_STATUS_LABELS,
  canRolePerform,
  filterAgreements,
} from '../../../utils/agreementUtils';
import { formatShortDate } from '../../../utils/validators';
import { AgreementEditor } from './AgreementEditor';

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

function statusStyle(status: AgreementStatus): string {
  switch (status) {
    case 'signed':
    case 'completed':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    case 'internally_approved':
    case 'sent_to_partner':
      return 'bg-amber-100 text-amber-950 border-amber-300';
    case 'needs_revision':
    case 'cancelled':
      return 'bg-red-100 text-red-900 border-red-300';
    case 'archived':
      return 'bg-stone-200 text-stone-800 border-stone-300';
    default:
      return 'bg-[#F8F5ED] text-[#0B3027] border-[#C6A15B]/45';
  }
}

export function AgreementManager() {
  const { lang, state, adminSession, deleteAgreement } = useApp();
  const canDelete = canRolePerform(adminSession?.role || 'editor', 'delete_agreement');

  const [selectedAgreementId, setSelectedAgreementId] = useState<string | 'new' | null>(null);
  const [initialViewMode, setInitialViewMode] = useState<'editor' | 'preview'>('editor');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AgreementStatus | 'all'>('all');

  if (selectedAgreementId !== null) {
    const activeAgreement: CommercialAgreement | null =
      selectedAgreementId === 'new'
        ? null
        : state.agreements.find((a) => a.id === selectedAgreementId) || null;
    return (
      <AgreementEditor
        initialAgreement={activeAgreement}
        initialViewMode={initialViewMode}
        onClose={() => setSelectedAgreementId(null)}
      />
    );
  }

  const filtered = filterAgreements(state.agreements, statusFilter, searchQuery);

  return (
    <div className="space-y-6">
      {/* Header & CTA */}
      <div className="bg-white p-6 rounded-lg border border-[#0B3027]/12 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#946F2D]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Arsip Privat Admin — Tidak Pernah Tampil di Website Publik</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#0B3027]">
            {lang === 'ar' ? 'نظام إدارة اتفاقيات التعاون التجاري' : 'Sistem Manajemen Perjanjian Kerja Sama'}
          </h2>
          <p className="text-xs text-[#202522]/75 max-w-2xl">
            Buat perjanjian komersial B2B secara manual (28 kolom terstruktur + editor dokumen Indonesia/Arab RTL + pratinjau A4 + riwayat versi + arsip dokumen final bertanda tangan).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setInitialViewMode('editor');
            setSelectedAgreementId('new');
          }}
          className="inline-flex items-center gap-2 px-5 py-3 text-xs font-bold tracking-wide bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] transition-colors"
        >
          <Plus className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
          <span>TAMBAH PERJANJIAN BARU</span>
        </button>
      </div>

      {/* Search & 9-Status Filter */}
      <div className="bg-white p-4 rounded-lg border border-[#0B3027]/12 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#0B3027]/45 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, nomor perjanjian, nama mitra, atau negara..."
            className="w-full ps-9 pe-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md focus:outline-none focus:border-[#0B3027]"
          />
        </div>
        <select
          aria-label="Filter status perjanjian"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as AgreementStatus | 'all')}
          className="px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
        >
          <option value="all">Semua Status ({state.agreements.length})</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {AGREEMENT_STATUS_LABELS[st].id}
            </option>
          ))}
        </select>
      </div>

      {/* Agreement Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white p-12 rounded-lg border border-[#0B3027]/12 text-center space-y-3">
          <FileSignature className="w-10 h-10 text-[#C6A15B] mx-auto" />
          <p className="text-sm font-semibold text-[#0B3027]">Belum ada perjanjian yang cocok dengan pencarian Anda.</p>
          <button
            type="button"
            onClick={() => {
              setInitialViewMode('editor');
              setSelectedAgreementId('new');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0B3027] text-white rounded-md"
          >
            <Plus className="w-3.5 h-3.5" /> TAMBAH PERJANJIAN BARU
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((agr) => (
            <article
              key={agr.id}
              className="bg-white p-5 rounded-lg border border-[#0B3027]/12 hover:border-[#C6A15B]/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded border ${statusStyle(agr.status)}`}>
                    {AGREEMENT_STATUS_LABELS[agr.status][lang]}
                  </span>
                  <span className="font-mono text-[#0B3027]/75">{agr.agreementNumber || 'Tanpa Nomor'}</span>
                  <span className="text-[#202522]/55">· v{agr.version}</span>
                  <span className="text-[#946F2D] font-medium">
                    · {agr.languageMode === 'bilingual' ? 'ID + AR' : agr.languageMode === 'ar' ? 'Arab (RTL)' : 'Indonesia'}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-[#0B3027] truncate">{agr.title}</h3>
                {agr.titleAr && (
                  <p dir="rtl" className="font-arabic text-sm text-[#0B3027]/80 truncate">
                    {agr.titleAr}
                  </p>
                )}

                <p className="text-xs text-[#202522]/75">
                  <strong>Pihak Kedua:</strong> {agr.secondPartyName || '[Belum diisi]'} · {agr.country} ·{' '}
                  <strong>Diperbarui:</strong> {formatShortDate(agr.updatedAt, lang)}
                </p>

                {agr.signedDocument && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Dokumen final bertanda tangan terunggah ({agr.signedDocument.fileName})
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setInitialViewMode('preview');
                    setSelectedAgreementId(agr.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F8F5ED] text-[#0B3027] border border-[#C6A15B]/60 rounded-md hover:bg-[#EFE8D8]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pratinjau A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInitialViewMode('editor');
                    setSelectedAgreementId(agr.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31]"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>Buka Editor</span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    aria-label={`Hapus ${agr.title}`}
                    onClick={() => void deleteAgreement(agr.id)}
                    className="p-2 text-red-700 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
