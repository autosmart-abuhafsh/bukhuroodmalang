import type {
  AgreementBlock,
  AgreementStatus,
  CommercialAgreement,
  Language,
} from '../types/site';

export const AGREEMENT_STATUS_LABELS: Record<AgreementStatus, { id: string; ar: string }> = {
  draft: { id: 'Draf', ar: 'مسودة' },
  under_review: { id: 'Dalam Pemeriksaan', ar: 'قيد المراجعة' },
  needs_revision: { id: 'Perlu Revisi', ar: 'يحتاج إلى تعديل' },
  internally_approved: { id: 'Disetujui Internal', ar: 'معتمد داخلياً (غير موقّع بعد)' },
  sent_to_partner: { id: 'Dikirim ke Mitra', ar: 'مرسل إلى الشريك' },
  signed: { id: 'Ditandatangani', ar: 'موقّع رسمياً' },
  completed: { id: 'Selesai', ar: 'مكتمل' },
  cancelled: { id: 'Dibatalkan', ar: 'ملغى' },
  archived: { id: 'Diarsipkan', ar: 'مؤرشف' },
};

export interface InlineToken {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

/**
 * Pure, XSS-safe tokenizer for inline **bold**, __underline__, and *italic* formatting.
 * Renders via standard React elements with zero raw HTML injection.
 */
export function parseInlineFormatting(input: string): InlineToken[] {
  if (!input) return [];
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: input.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ text: raw.slice(2, -2), bold: true });
    } else if (raw.startsWith('__') && raw.endsWith('__')) {
      tokens.push({ text: raw.slice(2, -2), underline: true });
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ text: raw.slice(1, -1), italic: true });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ text: input.slice(lastIndex) });
  }
  return tokens;
}

export function createEmptyAgreement(actorName: string): Omit<CommercialAgreement, 'id' | 'createdAt' | 'updatedAt' | 'revisions' | 'version'> {
  const today = new Date().toISOString().slice(0, 10);
  return {
    classification: 'b2b_commercial',
    isPrivate: true,
    languageMode: 'bilingual',
    showLogo: true,
    status: 'draft',
    title: 'PERJANJIAN KERJA SAMA PASOKAN BUKHUR KALIMANTAN',
    titleAr: 'اتفاقية تعاون تجاري لتوريد بخور كاليمانتان',
    agreementNumber: '',
    agreementDate: today,
    firstPartyName: 'BUKHUR MALANG',
    firstPartyIdentity: '[Isi Identitas Badan Usaha / Penanggung Jawab Pihak Pertama]',
    firstPartyAddress: '[Isi Alamat Resmi Pihak Pertama, Malang, Indonesia]',
    secondPartyName: '',
    secondPartyIdentity: '',
    secondPartyAddress: '',
    country: 'Arab Saudi',
    partnershipType: 'Kerja Sama Impor & Distribusi B2B',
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
    blocks: [],
    humanLegalReviewed: false,
    signedDocument: null,
    createdBy: actorName,
  };
}

/**
 * Generates structured editable clauses from the 28 agreement form fields.
 * Intentionally leaves Arabic clauses as manual-entry placeholders when bilingual mode is active
 * so no automated legal translation occurs without human legal review.
 */
export function buildInitialBlocksFromFields(agr: Partial<CommercialAgreement>): AgreementBlock[] {
  const blocks: AgreementBlock[] = [];
  let artNum = 1;

  const pushArticle = (titleId: string, bodyId: string, titleAr: string, bodyAr: string) => {
    if (!bodyId.trim() && !bodyAr.trim()) return;
    blocks.push({
      id: `blk-art-${artNum}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'article',
      articleNumber: `Pasal ${artNum} / المادة ${artNum}`,
      contentId: `${titleId}\n${bodyId}`,
      contentAr: `${titleAr}\n${bodyAr}`,
      align: 'justify',
      spacing: 'normal',
    });
    artNum += 1;
  };

  pushArticle(
    'RUANG LINGKUP & JENIS KERJA SAMA',
    `Para Pihak sepakat mengadakan ${agr.partnershipType || '[Jenis Kerja Sama]'} untuk wilayah tujuan ${agr.country || '[Negara]'}.`,
    'نطاق ونوع التعاون التجاري',
    '[أدخل الصياغة القانونية العربية يدوياً بعد المراجعة البشرية]'
  );

  if (agr.productDescription || agr.orderQuantity || agr.unitPrice || agr.totalPrice) {
    blocks.push({
      id: `blk-tbl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'table',
      contentId: 'RINCIAN PRODUK, JUMLAH & NILAI PESANAN',
      contentAr: 'تفاصيل المنتجات والكميات والأسعار',
      tableHeaders: ['Deskripsi Produk', 'Jumlah Pesanan', 'Harga Satuan', 'Harga Total', 'Mata Uang'],
      tableRows: [
        [
          agr.productDescription || '-',
          agr.orderQuantity || '-',
          agr.unitPrice || '-',
          agr.totalPrice || '-',
          agr.currency || 'SAR',
        ],
      ],
      align: 'left',
      spacing: 'normal',
    });
  }

  pushArticle('KETENTUAN PEMBAYARAN', agr.paymentTerms || '', 'شروط الدفع والسداد', '');
  pushArticle(
    'KETENTUAN, LOKASI & JADWAL PENGIRIMAN',
    [
      agr.shippingTerms ? `Ketentuan: ${agr.shippingTerms}` : '',
      agr.shippingLocation ? `Lokasi Tujuan: ${agr.shippingLocation}` : '',
      agr.shippingSchedule ? `Jadwal: ${agr.shippingSchedule}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    'شروط وموقع وجدول الشحن',
    ''
  );
  pushArticle(
    'KETENTUAN KUALITAS & PENGEMASAN',
    [
      agr.qualityTerms ? `Kualitas: ${agr.qualityTerms}` : '',
      agr.packagingTerms ? `Pengemasan: ${agr.packagingTerms}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    'معايير الجودة والتعبئة والتغليف',
    ''
  );
  pushArticle(
    'HAK DAN KEWAJIBAN PIHAK PERTAMA',
    agr.firstPartyRightsObligations || '',
    'حقوق والتزامات الطرف الأول',
    ''
  );
  pushArticle(
    'HAK DAN KEWAJIBAN PIHAK KEDUA',
    agr.secondPartyRightsObligations || '',
    'حقوق والتزامات الطرف الثاني',
    ''
  );
  pushArticle('KERAHASIAAN', agr.confidentiality || '', 'السرية وعدم الإفصاح', '');
  pushArticle('KEADAAN KAHAR (FORCE MAJEURE)', agr.forceMajeure || '', 'القوة القاهرة', '');
  pushArticle(
    'PENYELESAIAN PERSELISIHAN & HUKUM YANG BERLAKU',
    [
      agr.disputeResolution ? `Penyelesaian Perselisihan: ${agr.disputeResolution}` : '',
      agr.governingLaw ? `Hukum yang Berlaku: ${agr.governingLaw}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    'تسوية المنازعات والقانون الواجب التطبيق',
    ''
  );
  pushArticle(
    'MASA BERLAKU & KETENTUAN TAMBAHAN',
    [
      agr.validityPeriod ? `Masa Berlaku: ${agr.validityPeriod}` : '',
      agr.additionalTerms ? `Ketentuan Tambahan: ${agr.additionalTerms}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    'مدة السريان والأحكام الإضافية',
    ''
  );

  blocks.push({
    id: `blk-sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'signature',
    contentId: 'Demikian Perjanjian Kerja Sama ini dibuat dan ditandatangani oleh perwakilan sah Para Pihak.',
    contentAr: 'حُررت هذه الاتفاقية ووُقّعت من قِبل الممثلين المفوضين عن الطرفين.',
    align: 'center',
    spacing: 'normal',
  });

  return blocks;
}

const SECTION_LABELS: Array<{ keys: Array<keyof CommercialAgreement>; label: string }> = [
  { keys: ['title', 'titleAr', 'agreementNumber', 'agreementDate', 'languageMode', 'showLogo'], label: 'Header & Identitas Dokumen' },
  { keys: ['firstPartyName', 'firstPartyIdentity', 'firstPartyAddress', 'secondPartyName', 'secondPartyIdentity', 'secondPartyAddress', 'country'], label: 'Identitas & Alamat Para Pihak' },
  { keys: ['partnershipType', 'productDescription', 'orderQuantity', 'unitPrice', 'totalPrice', 'currency'], label: 'Komersial, Produk & Harga' },
  { keys: ['paymentTerms', 'shippingTerms', 'shippingLocation', 'shippingSchedule'], label: 'Pembayaran & Pengiriman' },
  { keys: ['qualityTerms', 'packagingTerms'], label: 'Kualitas & Pengemasan' },
  { keys: ['firstPartyRightsObligations', 'secondPartyRightsObligations'], label: 'Hak & Kewajiban Para Pihak' },
  { keys: ['confidentiality', 'forceMajeure', 'disputeResolution', 'governingLaw', 'validityPeriod', 'additionalTerms'], label: 'Klausul Hukum & Tambahan' },
  { keys: ['signatureFirstPartyName', 'signatureFirstPartyTitle', 'signatureSecondPartyName', 'signatureSecondPartyTitle', 'signaturePlaceDate'], label: 'Area Tanda Tangan' },
  { keys: ['blocks'], label: 'Editor Pasal & Konten Dokumen' },
  { keys: ['status'], label: 'Status Perjanjian' },
  { keys: ['signedDocument'], label: 'Dokumen Final Bertanda Tangan' },
];

export function diffAgreementSections(
  prev: CommercialAgreement | null,
  next: Partial<CommercialAgreement>
): string[] {
  if (!prev) return ['Pembuatan Dokumen Awal'];
  const changed: string[] = [];
  for (const group of SECTION_LABELS) {
    const hasDiff = group.keys.some((key) => {
      if (!(key in next)) return false;
      return JSON.stringify(prev[key]) !== JSON.stringify(next[key]);
    });
    if (hasDiff) changed.push(group.label);
  }
  return changed.length > 0 ? changed : ['Pembaruan Minor'];
}

export function canRolePerform(
  role: 'super_admin' | 'admin' | 'editor',
  action: 'manage_users' | 'manage_settings' | 'approve_agreement' | 'delete_agreement' | 'publish_product' | 'manage_legality' | 'edit_content'
): boolean {
  if (role === 'super_admin') return true;
  if (role === 'admin') {
    return action !== 'manage_users' && action !== 'manage_settings';
  }
  // Editor permissions
  return action === 'edit_content';
}

export function filterAgreements(
  agreements: CommercialAgreement[],
  statusFilter: AgreementStatus | 'all',
  query: string
): CommercialAgreement[] {
  const q = query.trim().toLowerCase();
  return agreements.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (!q) return true;
    return [
      a.title,
      a.titleAr,
      a.agreementNumber,
      a.firstPartyName,
      a.secondPartyName,
      a.country,
      a.partnershipType,
      a.productDescription,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
}

export function formatAgreementDate(iso: string, lang: Language): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
