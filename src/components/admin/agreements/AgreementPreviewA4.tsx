import React from 'react';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileWarning,
  Printer,
  Save,
  ShieldCheck,
} from 'lucide-react';
import type { AgreementBlock, CommercialAgreement } from '../../../types/site';
import {
  AGREEMENT_STATUS_LABELS,
  formatAgreementDate,
  parseInlineFormatting,
} from '../../../utils/agreementUtils';
import { triggerAgreementPdfDownload } from '../../../utils/pdfExporter';
import { BrandEmblem } from '../../BrandMark';

interface AgreementPreviewA4Props {
  agreement: CommercialAgreement;
  canApprove: boolean;
  saving: boolean;
  onBackToEditor: () => void;
  onSaveDraft: () => Promise<void>;
  onApproveInternal: () => Promise<void>;
  onArchive: () => Promise<void>;
  onNotifyPdfDownloaded: () => void;
}

function FormattedText({
  text,
  bold,
  italic,
  underline,
}: {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}) {
  const tokens = parseInlineFormatting(text);
  const baseClass = [bold ? 'font-bold' : '', italic ? 'italic' : '', underline ? 'underline' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <span className={baseClass}>
      {tokens.map((tok, i) => {
        if (tok.bold) return <strong key={i}>{tok.text}</strong>;
        if (tok.underline) return <u key={i}>{tok.text}</u>;
        if (tok.italic) return <em key={i}>{tok.text}</em>;
        return <React.Fragment key={i}>{tok.text}</React.Fragment>;
      })}
    </span>
  );
}

function alignClass(align: AgreementBlock['align'], isRtl = false): string {
  if (align === 'center') return 'text-center';
  if (align === 'justify') return 'text-justify';
  if (align === 'right') return isRtl ? 'text-start' : 'text-right';
  return isRtl ? 'text-right' : 'text-left';
}

function spacingClass(spacing: AgreementBlock['spacing']): string {
  if (spacing === 'compact') return 'leading-snug';
  if (spacing === 'relaxed') return 'leading-loose';
  return 'leading-relaxed';
}

export function AgreementPreviewA4({
  agreement,
  canApprove,
  saving,
  onBackToEditor,
  onSaveDraft,
  onApproveInternal,
  onArchive,
  onNotifyPdfDownloaded,
}: AgreementPreviewA4Props) {
  const isArabicOnly = agreement.languageMode === 'ar';
  const isBilingual = agreement.languageMode === 'bilingual';
  const isIndonesianOnly = agreement.languageMode === 'id';
  const isLegallySigned = agreement.status === 'signed' || agreement.status === 'completed';
  const [exportingPdf, setExportingPdf] = React.useState(false);

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await triggerAgreementPdfDownload(agreement);
      onNotifyPdfDownloaded();
    } finally {
      setExportingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5" data-testid="agreement-a4-preview">
      {/* Sticky Preview Toolbar (Hidden when printing) */}
      <div className="no-print bg-[#0B3027] text-[#F8F5ED] rounded-lg border border-[#C6A15B]/45 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToEditor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#123D31] text-[#DCC18A] border border-[#C6A15B]/40 rounded-md hover:bg-[#194C3E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Editor</span>
          </button>
          <span className="text-xs text-[#F8F5ED]/75 hidden sm:inline">
            Pratinjau A4 · v{agreement.version} · {AGREEMENT_STATUS_LABELS[agreement.status].id}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveDraft()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white/10 text-white border border-white/20 rounded-md hover:bg-white/20 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-[#DCC18A]" />
            <span>Simpan Draf</span>
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white/10 text-white border border-white/20 rounded-md hover:bg-white/20"
          >
            <Printer className="w-3.5 h-3.5 text-[#DCC18A]" />
            <span>Cetak</span>
          </button>

          {canApprove && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void onApproveInternal()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-md hover:bg-emerald-600 disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Setujui Internal</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void onArchive()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white/10 text-[#F8F5ED] border border-white/20 rounded-md hover:bg-white/20 disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Arsipkan</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Honest Legal Notice Banner (Hidden on print if signed) */}
      {!isLegallySigned && (
        <div className="no-print bg-amber-50 border border-amber-300 rounded-lg p-4 flex items-start gap-3 text-xs text-amber-950">
          <FileWarning className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Status Saat Ini: {AGREEMENT_STATUS_LABELS[agreement.status].id}.</strong>{' '}
            Persetujuan internal tidak otomatis menjadikan draf ini sah secara hukum. Setelah ditandatangani oleh kedua belah pihak, unggah dokumen final bertanda tangan di tab <em>Dokumen Final Bertanda Tangan</em> pada Editor.
          </p>
        </div>
      )}

      {/* Professional A4 Paper Presentation */}
      <div className="bg-[#1B2421]/10 py-6 px-2 sm:px-6 rounded-xl overflow-x-auto">
        <p className="no-print sm:hidden text-[11px] text-[#0B3027]/70 text-center mb-2">
          Format kertas A4 resmi — unduh PDF untuk tampilan cetak penuh Bahasa Indonesia & Arab RTL.
        </p>
        <article
          dir={isArabicOnly ? 'rtl' : 'ltr'}
          className="agreement-a4-sheet mx-auto bg-white text-[#1A1F1D] w-full max-w-[210mm] min-h-[297mm] shadow-xl border border-[#0B3027]/15 px-5 sm:px-14 py-8 sm:py-12 flex flex-col justify-between"
        >
          <div className="space-y-6">
            {/* A4 Corporate Letterhead */}
            <header className="pb-5 border-b-2 border-[#0B3027] flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {agreement.showLogo && <BrandEmblem className="w-11 h-11 shrink-0" />}
                <div>
                  <p className="font-display text-lg font-bold tracking-[0.08em] text-[#0B3027]">
                    BUKHUR MALANG
                  </p>
                  <p className="text-[11px] text-[#5C6661]">
                    {isArabicOnly
                      ? 'إنتاج وتصدير بخور كاليمانتان والعود الفاخر — إندونيسيا'
                      : 'Produsen Bukhur Kalimantan & Oud Internasional — Indonesia'}
                  </p>
                </div>
              </div>

              <div className="text-end text-[11px] space-y-0.5 tabular-nums text-[#202522]/85">
                <p>
                  <span className="font-semibold text-[#0B3027]">
                    {isArabicOnly ? 'رقم الاتفاقية:' : 'Nomor:'}
                  </span>{' '}
                  {agreement.agreementNumber || '[Belum bernomor]'}
                </p>
                <p>
                  <span className="font-semibold text-[#0B3027]">
                    {isArabicOnly ? 'التاريخ:' : 'Tanggal:'}
                  </span>{' '}
                  {formatAgreementDate(agreement.agreementDate, isArabicOnly ? 'ar' : 'id')}
                </p>
                <p>
                  <span className="font-semibold text-[#0B3027]">
                    {isArabicOnly ? 'الحالة / النسخة:' : 'Status / Versi:'}
                  </span>{' '}
                  {AGREEMENT_STATUS_LABELS[agreement.status][isArabicOnly ? 'ar' : 'id']} (v{agreement.version})
                </p>
              </div>
            </header>

            {/* Agreement Title */}
            <div className="text-center space-y-2 py-2">
              {!isArabicOnly && (
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0B3027] tracking-wide uppercase">
                  {agreement.title || 'PERJANJIAN KERJA SAMA'}
                </h1>
              )}
              {(isArabicOnly || isBilingual) && agreement.titleAr && (
                <h2
                  dir="rtl"
                  className="font-arabic text-xl sm:text-2xl font-bold text-[#0B3027]"
                >
                  {agreement.titleAr}
                </h2>
              )}
              <div className="w-24 h-0.5 bg-[#C6A15B] mx-auto mt-2" />
              <p className="text-[11px] text-[#5C6661]">
                {agreement.partnershipType || 'Perjanjian Kerja Sama Komersial B2B'} · {agreement.country}
              </p>
            </div>

            {/* Identity of Parties */}
            <section className="agreement-block-avoid-break grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F8F5ED]/65 border border-[#C6A15B]/40 rounded-md p-4 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-[#0B3027] uppercase tracking-wide text-[11px]">
                  {isArabicOnly ? 'الطرف الأول' : 'PIHAK PERTAMA'}
                </p>
                <p className="font-semibold text-sm text-[#0B3027]">{agreement.firstPartyName || '-'}</p>
                <p className="text-[#202522]/85 leading-relaxed">{agreement.firstPartyIdentity || '-'}</p>
                <p className="text-[#202522]/75 leading-relaxed">
                  <strong>{isArabicOnly ? 'العنوان:' : 'Alamat:'}</strong> {agreement.firstPartyAddress || '-'}
                </p>
              </div>
              <div className="space-y-1 border-t md:border-t-0 md:border-s border-[#C6A15B]/35 pt-3 md:pt-0 md:ps-4">
                <p className="font-bold text-[#0B3027] uppercase tracking-wide text-[11px]">
                  {isArabicOnly ? 'الطرف الثاني' : 'PIHAK KEDUA'}
                </p>
                <p className="font-semibold text-sm text-[#0B3027]">{agreement.secondPartyName || '[Belum diisi]'}</p>
                <p className="text-[#202522]/85 leading-relaxed">{agreement.secondPartyIdentity || '-'}</p>
                <p className="text-[#202522]/75 leading-relaxed">
                  <strong>{isArabicOnly ? 'العنوان:' : 'Alamat:'}</strong> {agreement.secondPartyAddress || '-'} ({agreement.country || '-'})
                </p>
              </div>
            </section>

            {/* Commercial Key Summary Table */}
            {(agreement.productDescription || agreement.orderQuantity || agreement.totalPrice) && (
              <section className="agreement-block-avoid-break overflow-x-auto">
                <table className="w-full border-collapse text-xs border border-[#0B3027]/25">
                  <thead>
                    <tr className="bg-[#0B3027] text-[#F8F5ED]">
                      <th className="py-2 px-3 text-start font-semibold border border-[#0B3027]/25">
                        {isArabicOnly ? 'وصف المنتج' : 'Deskripsi Produk'}
                      </th>
                      <th className="py-2 px-3 text-start font-semibold border border-[#0B3027]/25">
                        {isArabicOnly ? 'الكمية' : 'Jumlah'}
                      </th>
                      <th className="py-2 px-3 text-start font-semibold border border-[#0B3027]/25">
                        {isArabicOnly ? 'سعر الوحدة' : 'Harga Satuan'}
                      </th>
                      <th className="py-2 px-3 text-start font-semibold border border-[#0B3027]/25">
                        {isArabicOnly ? 'الإجمالي' : 'Harga Total'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-2 px-3 border border-[#0B3027]/20">{agreement.productDescription || '-'}</td>
                      <td className="py-2 px-3 border border-[#0B3027]/20 tabular-nums">{agreement.orderQuantity || '-'}</td>
                      <td className="py-2 px-3 border border-[#0B3027]/20 tabular-nums">
                        {agreement.unitPrice ? `${agreement.unitPrice} ${agreement.currency}` : '-'}
                      </td>
                      <td className="py-2 px-3 border border-[#0B3027]/20 font-semibold tabular-nums">
                        {agreement.totalPrice ? `${agreement.totalPrice} ${agreement.currency}` : '-'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </section>
            )}

            {/* Document Body Blocks (Articles, Headings, Paragraphs, Lists, Tables, Signatures) */}
            <div className="space-y-5 text-[12.5px]">
              {agreement.blocks.map((block) => {
                const spaceCls = spacingClass(block.spacing);

                if (block.type === 'table') {
                  return (
                    <section key={block.id} className="agreement-block-avoid-break space-y-2">
                      {!isArabicOnly && block.contentId && (
                        <h3 className="font-display text-sm font-bold text-[#0B3027]">{block.contentId}</h3>
                      )}
                      {(isArabicOnly || isBilingual) && block.contentAr && (
                        <h3 dir="rtl" className="font-arabic text-sm font-bold text-[#0B3027]">
                          {block.contentAr}
                        </h3>
                      )}
                      <table className="w-full border-collapse text-xs border border-[#0B3027]/25">
                        <thead>
                          <tr className="bg-[#F8F5ED] text-[#0B3027]">
                            {(block.tableHeaders || []).map((h, i) => (
                              <th key={i} className="py-2 px-2.5 text-start font-semibold border border-[#0B3027]/20">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(block.tableRows || []).map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="py-1.5 px-2.5 border border-[#0B3027]/20">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                  );
                }

                if (block.type === 'signature') {
                  return (
                    <section
                      key={block.id}
                      className="agreement-block-avoid-break pt-6 mt-6 border-t border-[#0B3027]/20 space-y-6"
                    >
                      <div className={isBilingual ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'space-y-2'}>
                        {!isArabicOnly && (
                          <p className={`text-xs text-[#202522]/85 ${alignClass(block.align)} ${spaceCls}`}>
                            <FormattedText text={block.contentId} bold={block.bold} italic={block.italic} underline={block.underline} />
                          </p>
                        )}
                        {(isArabicOnly || isBilingual) && (
                          <p dir="rtl" className={`font-arabic text-xs text-[#202522]/85 ${alignClass(block.align, true)} ${spaceCls}`}>
                            <FormattedText text={block.contentAr} bold={block.bold} italic={block.italic} underline={block.underline} />
                          </p>
                        )}
                      </div>

                      <p className="text-center text-xs font-medium text-[#0B3027]">
                        {agreement.signaturePlaceDate || `${agreement.agreementDate}`}
                      </p>

                      <div className="grid grid-cols-2 gap-8 pt-2 text-center text-xs">
                        <div className="space-y-16">
                          <div>
                            <p className="font-bold text-[#0B3027]">
                              {isArabicOnly ? 'الطرف الأول' : 'PIHAK PERTAMA'}
                            </p>
                            <p className="text-[11px] text-[#5C6661]">{agreement.firstPartyName}</p>
                          </div>
                          <div className="pt-2 border-t border-[#0B3027]/60 mx-4">
                            <p className="font-bold text-[#0B3027]">
                              {agreement.signatureFirstPartyName || '( ................................. )'}
                            </p>
                            <p className="text-[11px] text-[#5C6661]">{agreement.signatureFirstPartyTitle}</p>
                          </div>
                        </div>

                        <div className="space-y-16">
                          <div>
                            <p className="font-bold text-[#0B3027]">
                              {isArabicOnly ? 'الطرف الثاني' : 'PIHAK KEDUA'}
                            </p>
                            <p className="text-[11px] text-[#5C6661]">{agreement.secondPartyName || '-'}</p>
                          </div>
                          <div className="pt-2 border-t border-[#0B3027]/60 mx-4">
                            <p className="font-bold text-[#0B3027]">
                              {agreement.signatureSecondPartyName || '( ................................. )'}
                            </p>
                            <p className="text-[11px] text-[#5C6661]">{agreement.signatureSecondPartyTitle}</p>
                          </div>
                        </div>
                      </div>
                    </section>
                  );
                }

                if (block.type === 'list') {
                  const ListTag = block.listStyle === 'numbered' ? 'ol' : 'ul';
                  const listCls = block.listStyle === 'numbered' ? 'list-decimal ps-5' : 'list-disc ps-5';
                  return (
                    <section key={block.id} className="agreement-block-avoid-break space-y-2">
                      <div className={isBilingual ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : ''}>
                        {!isArabicOnly && (
                          <div className={`space-y-1 ${spaceCls}`}>
                            {block.contentId && <p className="font-semibold text-[#0B3027]">{block.contentId}</p>}
                            <ListTag className={`${listCls} space-y-1`}>
                              {(block.itemsId || []).map((item, idx) => (
                                <li key={idx}>
                                  <FormattedText text={item} bold={block.bold} italic={block.italic} underline={block.underline} />
                                </li>
                              ))}
                            </ListTag>
                          </div>
                        )}
                        {(isArabicOnly || isBilingual) && (
                          <div dir="rtl" className={`font-arabic space-y-1 ${spaceCls}`}>
                            {block.contentAr && <p className="font-semibold text-[#0B3027]">{block.contentAr}</p>}
                            <ListTag className={`${listCls} space-y-1`}>
                              {(block.itemsAr || []).map((item, idx) => (
                                <li key={idx}>
                                  <FormattedText text={item} bold={block.bold} italic={block.italic} underline={block.underline} />
                                </li>
                              ))}
                            </ListTag>
                          </div>
                        )}
                      </div>
                    </section>
                  );
                }

                // Heading, Article, Paragraph
                const renderSide = (text: string, isAr: boolean) => {
                  const lines = text.split('\n');
                  if (block.type === 'heading') {
                    return (
                      <h3
                        dir={isAr ? 'rtl' : 'ltr'}
                        className={`${isAr ? 'font-arabic' : 'font-display'} text-sm font-bold text-[#0B3027] uppercase tracking-wide ${alignClass(block.align, isAr)}`}
                      >
                        <FormattedText text={text} bold={block.bold} italic={block.italic} underline={block.underline} />
                      </h3>
                    );
                  }
                  if (block.type === 'article') {
                    const heading = lines[0] || '';
                    const rest = lines.slice(1);
                    let displayArtNum = block.articleNumber || '';
                    if (displayArtNum.includes('/')) {
                      const [idPart, arPart] = displayArtNum.split('/').map((s) => s.trim());
                      displayArtNum = isAr ? (arPart || idPart) : idPart;
                    }
                    return (
                      <div dir={isAr ? 'rtl' : 'ltr'} className={`${isAr ? 'font-arabic' : ''} space-y-1.5`}>
                        <p className="font-bold text-[#0B3027] text-xs uppercase tracking-wide">
                          {displayArtNum ? `${displayArtNum} — ` : ''}
                          {heading}
                        </p>
                        {rest.map((line, idx) => (
                          <p key={idx} className={`${alignClass(block.align, isAr)} ${spaceCls} text-[#202522]`}>
                            <FormattedText text={line} bold={block.bold} italic={block.italic} underline={block.underline} />
                          </p>
                        ))}
                      </div>
                    );
                  }
                  return (
                    <div dir={isAr ? 'rtl' : 'ltr'} className={`${isAr ? 'font-arabic' : ''} space-y-1.5`}>
                      {lines.map((line, idx) => (
                        <p key={idx} className={`${alignClass(block.align, isAr)} ${spaceCls} text-[#202522]`}>
                          <FormattedText text={line} bold={block.bold} italic={block.italic} underline={block.underline} />
                        </p>
                      ))}
                    </div>
                  );
                };

                return (
                  <section
                    key={block.id}
                    className={`agreement-block-avoid-break ${
                      isBilingual ? 'grid grid-cols-1 md:grid-cols-2 gap-6 pb-3 border-b border-[#0B3027]/8' : ''
                    }`}
                  >
                    {!isArabicOnly && renderSide(block.contentId || '', false)}
                    {(isArabicOnly || isBilingual) && renderSide(block.contentAr || '', true)}
                    {isIndonesianOnly && null}
                  </section>
                );
              })}
            </div>
          </div>

          {/* A4 Document Footer with Page Number & Verification Badge */}
          <footer className="mt-10 pt-4 border-t border-[#C6A15B]/50 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#5C6661]">
            <div className="flex items-center gap-2">
              {agreement.signedDocument ? (
                <span className="inline-flex items-center gap-1 text-[#0B3027] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  Dokumen Final Bertanda Tangan Terlampir ({agreement.signedDocument.fileName})
                </span>
              ) : (
                <span>BUKHUR MALANG — Dokumen Komersial B2B Privat (Rahasia)</span>
              )}
            </div>
            <div className="tabular-nums font-medium">
              {isArabicOnly ? 'صفحة ١ · نسخة رقم ' + agreement.version : `Halaman 1 · Versi ${agreement.version}`}
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
