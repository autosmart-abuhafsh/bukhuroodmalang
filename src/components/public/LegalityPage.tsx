import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Eye, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import type { DocumentCategory, LegalityDocument } from '../../types/site';
import { GeometricDivider } from '../BrandMark';

export function LegalityPage() {
  const { lang, state, navigate } = useApp();
  const t = getTranslations(lang);
  const [activeCat, setActiveCat] = useState<DocumentCategory | 'all'>('all');
  const [previewDoc, setPreviewDoc] = useState<LegalityDocument | null>(null);
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const publicDocs = state.legalityDocuments.filter((doc) => doc.visibility !== 'private_admin');
  const filteredDocs =
    activeCat === 'all' ? publicDocs : publicDocs.filter((doc) => doc.category === activeCat);

  const categoryList: Array<{ id: DocumentCategory | 'all'; label: string }> = [
    { id: 'all', label: lang === 'ar' ? 'جميع الفئات' : 'Semua Kategori' },
    { id: 'company_legality', label: t.legalityPage.categories.company_legality },
    { id: 'producer_identity', label: t.legalityPage.categories.producer_identity },
    { id: 'trade_document', label: t.legalityPage.categories.trade_document },
    { id: 'origin_document', label: t.legalityPage.categories.origin_document },
    { id: 'export_document', label: t.legalityPage.categories.export_document },
    { id: 'saudi_partnership_doc', label: t.legalityPage.categories.saudi_partnership_doc },
    { id: 'verified_certificate', label: t.legalityPage.categories.verified_certificate },
  ];

  const handleDownloadSummary = (doc: LegalityDocument) => {
    const content = [
      `BUKHUR MALANG — ${doc.title[lang]}`,
      `Category: ${t.legalityPage.categories[doc.category]}`,
      `Status: ${t.legalityPage.statusLabels[doc.status]}`,
      `Reference: ${doc.referencePlaceholder}`,
      `Description: ${doc.description[lang]}`,
      `Updated: ${doc.updatedAt}`,
      '',
      'Note: Commercial B2B document structure. Official verified certificates & numbers are published only after Admin verification.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${doc.id}-summary.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[#F8F5ED] text-[#202522]">
      {/* Page Header Band */}
      <section className="bg-[#0B3027] text-[#F8F5ED] py-16 lg:py-20 bg-arabesque-subtle border-b border-[#C6A15B]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#DCC18A] hover:text-white transition-colors"
          >
            <BackIcon className="w-4 h-4" aria-hidden="true" />
            <span>{t.legalityPage.backHome}</span>
          </button>

          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-semibold text-[#C6A15B]">{t.legalityPage.kicker}</p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white">
              {t.legalityPage.title}
            </h1>
            <p className="text-sm sm:text-base text-[#F8F5ED]/80 leading-relaxed">
              {t.legalityPage.subtitle}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        {/* Mandatory B2B vs Government-to-Government Distinction Panel */}
        <section className="bg-white p-7 sm:p-8 rounded-lg border border-[#0B3027]/15">
          <div className="flex items-center gap-2.5 text-[#0B3027] mb-4">
            <ShieldCheck className="w-5 h-5 text-[#C6A15B] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-xl sm:text-2xl font-semibold">
              {t.legalityPage.distinctionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="p-5 rounded-md bg-[#F8F5ED] border border-[#0B3027]/12 space-y-2">
              <h3 className="font-display text-base font-semibold text-[#0B3027]">
                {t.legalityPage.distinctionB2bTitle}
              </h3>
              <p className="text-sm leading-relaxed text-[#202522]/80">
                {t.legalityPage.distinctionB2bDesc}
              </p>
            </div>

            <div className="p-5 rounded-md bg-[#F8F5ED] border border-[#C6A15B]/45 space-y-2">
              <h3 className="font-display text-base font-semibold text-[#0B3027]">
                {t.legalityPage.distinctionGovTitle}
              </h3>
              <p className="text-sm leading-relaxed text-[#202522]/80">
                {t.legalityPage.distinctionGovDesc}
              </p>
            </div>
          </div>
        </section>

        {/* Category Filter Bar */}
        <div
          role="tablist"
          aria-label={t.legalityPage.kicker}
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#0B3027]/10 rounded-lg"
        >
          {categoryList.map((cat) => {
            const active = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCat(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0B3027] text-[#F8F5ED]'
                    : 'text-[#202522]/75 hover:text-[#0B3027] hover:bg-[#F8F5ED]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Document Repository Cards */}
        {filteredDocs.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-lg border border-[#0B3027]/10 text-sm text-[#202522]/70">
            {t.legalityPage.noDocs}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredDocs.map((doc) => (
              <article
                key={doc.id}
                className="bg-white p-6 sm:p-7 rounded-lg border border-[#0B3027]/12 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B3027]/70">
                    <span className="font-semibold text-[#0B3027]">
                      {t.legalityPage.categories[doc.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#946F2D] font-medium">
                      {t.legalityPage.statusLabels[doc.status]}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-[#0B3027]">
                    {doc.title[lang]}
                  </h3>

                  <p className="text-xs font-mono text-[#202522]/70 bg-[#F8F5ED] px-3 py-2 rounded border border-[#0B3027]/10">
                    {doc.referencePlaceholder}
                  </p>

                  <p className="text-sm leading-relaxed text-[#202522]/80">
                    {doc.description[lang]}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#0B3027]/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#202522]/65">
                    {t.legalityPage.visibilityLabels[doc.visibility]}
                  </span>

                  <div className="flex items-center gap-2.5">
                    {doc.visibility === 'partner_request' ? (
                      <button
                        type="button"
                        onClick={() => navigate('/', 'formulir-kerja-sama')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B3027] border border-[#0B3027]/25 rounded-md hover:bg-[#F8F5ED]"
                      >
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.legalityPage.requestAccess}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B3027] border border-[#0B3027]/25 rounded-md hover:bg-[#F8F5ED]"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.legalityPage.viewDoc}</span>
                        </button>
                        {doc.visibility === 'public_download' && (
                          <button
                            type="button"
                            onClick={() => handleDownloadSummary(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31]"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.legalityPage.downloadDoc}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-[#F8F5ED] text-[#202522] w-full max-w-xl rounded-lg border border-[#C6A15B]/45 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#0B3027] text-[#F8F5ED]">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <h3 id="doc-preview-title" className="font-display text-lg font-semibold">
                  {t.legalityPage.previewModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close"
                className="w-8 h-8 inline-flex items-center justify-center rounded hover:bg-[#123D31]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#0B3027]/70">
                  {t.legalityPage.categories[previewDoc.category]}
                </p>
                <h4 className="font-display text-xl font-semibold text-[#0B3027] mt-1">
                  {previewDoc.title[lang]}
                </h4>
              </div>
              <p className="text-xs font-mono bg-white p-3 rounded border border-[#0B3027]/12">
                {previewDoc.referencePlaceholder}
              </p>
              <p className="text-sm text-[#202522]/85 leading-relaxed">
                {previewDoc.description[lang]}
              </p>
              <GeometricDivider />
              <p className="text-xs text-[#946F2D] leading-relaxed">
                {t.legalityPage.demoDocNotice}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
