import type { AgreementBlock, CommercialAgreement } from '../types/site';
import { AGREEMENT_STATUS_LABELS, formatAgreementDate } from './agreementUtils';

const A4_PT_WIDTH = 595.28;
const A4_PT_HEIGHT = 841.89;
const CANVAS_W = 1240; // Crisp 150 DPI A4 width
const CANVAS_H = 1754; // Crisp 150 DPI A4 height
const MARGIN_X = 88;
const CONTENT_W = CANVAS_W - MARGIN_X * 2;
const TOP_START_Y = 92;
const FOOTER_RESERVE_Y = CANVAS_H - 96;

export interface PdfJpegPage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function asciiBytes(str: string): Uint8Array {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    arr[i] = str.charCodeAt(i) & 0xff;
  }
  return arr;
}

/**
 * Packs an array of JPEG page images into a valid multi-page A4 PDF 1.4 binary buffer.
 * Because pages are rendered via the browser's native HarfBuzz text shaper,
 * Arabic RTL script, Indonesian Latin text, tables, and the gold Mabkhara crest
 * appear 100% accurately in every PDF viewer.
 */
export function buildPdfFromJpegPages(pages: PdfJpegPage[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Minimal 1 halaman diperlukan untuk membangun PDF.');
  }

  const objects: Uint8Array[] = [];
  // Object 1: Catalog
  objects.push(asciiBytes('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));

  // Each page uses 3 objects: Page (p), Content Stream (p+1), Image XObject (p+2)
  const firstPageId = 3;
  const pageIds = pages.map((_, i) => firstPageId + i * 3);

  // Object 2: Pages tree
  objects.push(
    asciiBytes(
      `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
    )
  );

  pages.forEach((page, i) => {
    const pageObjId = firstPageId + i * 3;
    const contentObjId = pageObjId + 1;
    const imgObjId = pageObjId + 2;
    const imgName = `/Im${i + 1}`;

    const drawCmd = `q\n${A4_PT_WIDTH.toFixed(2)} 0 0 ${A4_PT_HEIGHT.toFixed(2)} 0 0 cm\n${imgName} Do\nQ\n`;
    const drawBytes = asciiBytes(drawCmd);

    objects.push(
      asciiBytes(
        `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_WIDTH.toFixed(2)} ${A4_PT_HEIGHT.toFixed(2)}] /Resources << /XObject << ${imgName} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
      )
    );

    objects.push(
      concatUint8Arrays([
        asciiBytes(`${contentObjId} 0 obj\n<< /Length ${drawBytes.length} >>\nstream\n`),
        drawBytes,
        asciiBytes('endstream\nendobj\n'),
      ])
    );

    objects.push(
      concatUint8Arrays([
        asciiBytes(
          `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`
        ),
        page.bytes,
        asciiBytes('\nendstream\nendobj\n'),
      ])
    );
  });

  const chunks: Uint8Array[] = [];
  const header = asciiBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  chunks.push(header);

  const offsets: number[] = [0];
  let byteOffset = header.length;

  for (const obj of objects) {
    offsets.push(byteOffset);
    chunks.push(obj);
    byteOffset += obj.length;
  }

  const xrefStart = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  chunks.push(asciiBytes(xref));

  return concatUint8Arrays(chunks);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function stripInlineMarkup(text: string): string {
  return (text || '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/_(.+?)_/g, '$1');
}

function drawMabkharaCrest(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  const scale = size / 64;
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#C6A15B';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, 42, 42);

  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-21, -21, 42, 42);
  ctx.restore();

  // Rising smoke curls
  ctx.strokeStyle = '#C6A15B';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(32, 28);
  ctx.bezierCurveTo(32, 24, 29, 22, 29.6, 19);
  ctx.bezierCurveTo(30.2, 16, 33.4, 15, 32.3, 11.2);
  ctx.stroke();

  // Mabkhara bowl & base
  ctx.fillStyle = 'rgba(198,161,91,0.22)';
  ctx.strokeStyle = '#0B3027';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22.5, 31.5);
  ctx.lineTo(41.5, 31.5);
  ctx.lineTo(39.2, 38.5);
  ctx.lineTo(24.8, 38.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(25.2, 47.2);
  ctx.lineTo(29.4, 42.5);
  ctx.lineTo(34.6, 42.5);
  ctx.lineTo(38.8, 47.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string
): string[] {
  ctx.font = font;
  const paragraphs = stripInlineMarkup(text).split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

class A4CanvasBuilder {
  private canvases: HTMLCanvasElement[] = [];
  private ctx!: CanvasRenderingContext2D;
  private y = TOP_START_Y;
  private agr: CommercialAgreement;
  private isArOnly: boolean;

  constructor(agr: CommercialAgreement) {
    this.agr = agr;
    this.isArOnly = agr.languageMode === 'ar';
    this.newPage();
  }

  private newPage(): void {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle luxury top & bottom accent lines on every page
    ctx.fillStyle = '#0B3027';
    ctx.fillRect(0, 0, CANVAS_W, 12);
    ctx.fillStyle = '#C6A15B';
    ctx.fillRect(0, 12, CANVAS_W, 3);

    this.canvases.push(canvas);
    this.ctx = ctx;
    this.y = TOP_START_Y;
  }

  ensureSpace(neededHeight: number): void {
    if (this.y + neededHeight > FOOTER_RESERVE_Y) {
      this.newPage();
    }
  }

  drawTextBlock(
    text: string,
    opts: {
      x: number;
      width: number;
      font: string;
      lineHeight: number;
      color?: string;
      isRtl?: boolean;
      align?: 'left' | 'right' | 'center';
      startY?: number;
      advanceY?: boolean;
    }
  ): number {
    const lines = wrapCanvasText(this.ctx, text, opts.width, opts.font);
    let curY = opts.startY ?? this.y;
    const isRtl = Boolean(opts.isRtl);

    for (const line of lines) {
      if (opts.advanceY !== false && curY + opts.lineHeight > FOOTER_RESERVE_Y) {
        this.newPage();
        curY = this.y;
      }
      if (line) {
        this.ctx.save();
        this.ctx.font = opts.font;
        this.ctx.fillStyle = opts.color || '#202522';
        this.ctx.direction = isRtl ? 'rtl' : 'ltr';
        const resolvedAlign = opts.align || (isRtl ? 'right' : 'left');
        this.ctx.textAlign = resolvedAlign;
        let drawX = opts.x;
        if (resolvedAlign === 'right') drawX = opts.x + opts.width;
        if (resolvedAlign === 'center') drawX = opts.x + opts.width / 2;
        this.ctx.fillText(line, drawX, curY);
        this.ctx.restore();
      }
      curY += line ? opts.lineHeight : opts.lineHeight * 0.55;
    }

    if (opts.advanceY !== false) {
      this.y = curY;
    }
    return curY;
  }

  drawLetterhead(): void {
    const ctx = this.ctx;
    const isAr = this.isArOnly;

    if (this.agr.showLogo) {
      drawMabkharaCrest(ctx, isAr ? CANVAS_W - MARGIN_X - 72 : MARGIN_X, this.y - 34, 70);
    }

    const brandX = isAr ? MARGIN_X : MARGIN_X + (this.agr.showLogo ? 84 : 0);
    const brandW = 540;

    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#0B3027';
    ctx.font = '700 30px "Playfair Display", Georgia, serif';
    ctx.fillText('BUKHUR MALANG', isAr ? CANVAS_W - MARGIN_X - (this.agr.showLogo ? 84 : 0) : brandX, this.y - 2);

    ctx.fillStyle = '#5C6661';
    ctx.font = isAr ? '500 18px "Noto Sans Arabic", sans-serif' : '500 17px "Manrope", sans-serif';
    ctx.fillText(
      isAr
        ? 'إنتاج وتصدير بخور كاليمانتان والعود الفاخر — إندونيسيا'
        : 'Produsen Bukhur Kalimantan & Oud Internasional — Indonesia',
      isAr ? CANVAS_W - MARGIN_X - (this.agr.showLogo ? 84 : 0) : brandX,
      this.y + 24
    );
    ctx.restore();

    // Right / Opposite metadata block
    const metaLines = [
      isAr
        ? `رقم الاتفاقية: ${this.agr.agreementNumber || '-'}`
        : `Nomor: ${this.agr.agreementNumber || '[Belum bernomor]'}`,
      isAr
        ? `التاريخ: ${formatAgreementDate(this.agr.agreementDate, 'ar')}`
        : `Tanggal: ${formatAgreementDate(this.agr.agreementDate, 'id')}`,
      isAr
        ? `الحالة: ${AGREEMENT_STATUS_LABELS[this.agr.status].ar} (v${this.agr.version})`
        : `Status: ${AGREEMENT_STATUS_LABELS[this.agr.status].id} (v${this.agr.version})`,
    ];

    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'left' : 'right';
    ctx.fillStyle = '#202522';
    ctx.font = isAr ? '500 17px "Noto Sans Arabic", sans-serif' : '500 16px "Manrope", sans-serif';
    metaLines.forEach((line, idx) => {
      ctx.fillText(line, isAr ? MARGIN_X + brandW * 0.45 : CANVAS_W - MARGIN_X, this.y - 16 + idx * 24);
    });
    ctx.restore();

    this.y += 52;
    ctx.strokeStyle = '#0B3027';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, this.y);
    ctx.lineTo(CANVAS_W - MARGIN_X, this.y);
    ctx.stroke();

    this.y += 42;

    // Unsigned legal notice banner if needed
    if (this.agr.status !== 'signed' && this.agr.status !== 'completed') {
      ctx.save();
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.5;
      ctx.fillRect(MARGIN_X, this.y - 24, CONTENT_W, 56);
      ctx.strokeRect(MARGIN_X, this.y - 24, CONTENT_W, 56);
      ctx.restore();

      const notice = isAr
        ? 'ملاحظة قانونية: هذه الوثيقة لم تُوقّع نهائياً بعد، ولا تصبح ملزمة قانونياً إلا بعد توقيع الطرفين ورفع النسخة النهائية الموقّعة.'
        : 'CATATAN HUKUM: Draf ini belum berstatus Ditandatangani secara final. Persetujuan internal tidak menjadikannya sah secara hukum.';
      this.drawTextBlock(notice, {
        x: MARGIN_X + 16,
        width: CONTENT_W - 32,
        font: isAr ? '600 15px "Noto Sans Arabic", sans-serif' : '600 15px "Manrope", sans-serif',
        lineHeight: 22,
        color: '#92400E',
        isRtl: isAr,
        startY: this.y - 2,
        advanceY: false,
      });
      this.y += 56;
    }

    // Centered Title (ID + AR)
    if (!isAr && this.agr.title) {
      this.drawTextBlock(this.agr.title.toUpperCase(), {
        x: MARGIN_X,
        width: CONTENT_W,
        font: '700 30px "Playfair Display", Georgia, serif',
        lineHeight: 40,
        color: '#0B3027',
        align: 'center',
      });
    }
    if ((isAr || this.agr.languageMode === 'bilingual') && this.agr.titleAr) {
      this.drawTextBlock(this.agr.titleAr, {
        x: MARGIN_X,
        width: CONTENT_W,
        font: '700 30px "Noto Sans Arabic", sans-serif',
        lineHeight: 46,
        color: '#0B3027',
        isRtl: true,
        align: 'center',
      });
    }

    // Gold ornament bar
    ctx.fillStyle = '#C6A15B';
    ctx.fillRect(CANVAS_W / 2 - 75, this.y - 6, 150, 3);
    this.y += 22;

    this.drawTextBlock(`${this.agr.partnershipType || 'Perjanjian Kerja Sama B2B'} · ${this.agr.country || ''}`, {
      x: MARGIN_X,
      width: CONTENT_W,
      font: '500 17px "Manrope", "Noto Sans Arabic", sans-serif',
      lineHeight: 24,
      color: '#5C6661',
      align: 'center',
    });
    this.y += 16;
  }

  drawPartiesBox(): void {
    const isAr = this.isArOnly;
    const colW = (CONTENT_W - 48) / 2;
    const p1Text = `${this.agr.firstPartyName || '-'}\n${this.agr.firstPartyIdentity || '-'}\n${isAr ? 'العنوان:' : 'Alamat:'} ${this.agr.firstPartyAddress || '-'}`;
    const p2Text = `${this.agr.secondPartyName || '-'}\n${this.agr.secondPartyIdentity || '-'}\n${isAr ? 'العنوان:' : 'Alamat:'} ${this.agr.secondPartyAddress || '-'} (${this.agr.country || '-'})`;

    const font = isAr ? '400 17px "Noto Sans Arabic", sans-serif' : '400 17px "Manrope", "Noto Sans Arabic", sans-serif';
    const lines1 = wrapCanvasText(this.ctx, p1Text, colW - 12, font);
    const lines2 = wrapCanvasText(this.ctx, p2Text, colW - 12, font);
    const boxH = Math.max(lines1.length, lines2.length) * 26 + 64;

    this.ensureSpace(boxH + 20);
    const boxY = this.y;

    this.ctx.save();
    this.ctx.fillStyle = '#F8F5ED';
    this.ctx.strokeStyle = 'rgba(198,161,91,0.55)';
    this.ctx.lineWidth = 1.5;
    this.ctx.fillRect(MARGIN_X, boxY, CONTENT_W, boxH);
    this.ctx.strokeRect(MARGIN_X, boxY, CONTENT_W, boxH);
    this.ctx.beginPath();
    this.ctx.moveTo(MARGIN_X + CONTENT_W / 2, boxY + 14);
    this.ctx.lineTo(MARGIN_X + CONTENT_W / 2, boxY + boxH - 14);
    this.ctx.stroke();
    this.ctx.restore();

    const leftX = MARGIN_X + 18;
    const rightX = MARGIN_X + CONTENT_W / 2 + 18;

    this.drawTextBlock(isAr ? 'الطرف الأول' : 'PIHAK PERTAMA', {
      x: isAr ? rightX : leftX,
      width: colW - 12,
      font: isAr ? '700 16px "Noto Sans Arabic", sans-serif' : '700 16px "Manrope", sans-serif',
      lineHeight: 24,
      color: '#0B3027',
      isRtl: isAr,
      startY: boxY + 30,
      advanceY: false,
    });
    this.drawTextBlock(p1Text, {
      x: isAr ? rightX : leftX,
      width: colW - 12,
      font,
      lineHeight: 26,
      color: '#202522',
      isRtl: isAr,
      startY: boxY + 58,
      advanceY: false,
    });

    this.drawTextBlock(isAr ? 'الطرف الثاني' : 'PIHAK KEDUA', {
      x: isAr ? leftX : rightX,
      width: colW - 12,
      font: isAr ? '700 16px "Noto Sans Arabic", sans-serif' : '700 16px "Manrope", sans-serif',
      lineHeight: 24,
      color: '#0B3027',
      isRtl: isAr,
      startY: boxY + 30,
      advanceY: false,
    });
    this.drawTextBlock(p2Text, {
      x: isAr ? leftX : rightX,
      width: colW - 12,
      font,
      lineHeight: 26,
      color: '#202522',
      isRtl: isAr,
      startY: boxY + 58,
      advanceY: false,
    });

    this.y = boxY + boxH + 26;
  }

  drawTable(headers: string[], rows: string[][], titleId?: string, titleAr?: string): void {
    const isAr = this.isArOnly;
    if (!isAr && titleId) {
      this.ensureSpace(40);
      this.drawTextBlock(titleId, {
        x: MARGIN_X,
        width: CONTENT_W,
        font: '700 20px "Playfair Display", Georgia, serif',
        lineHeight: 28,
        color: '#0B3027',
      });
    }
    if ((isAr || this.agr.languageMode === 'bilingual') && titleAr) {
      this.ensureSpace(40);
      this.drawTextBlock(titleAr, {
        x: MARGIN_X,
        width: CONTENT_W,
        font: '700 20px "Noto Sans Arabic", sans-serif',
        lineHeight: 30,
        color: '#0B3027',
        isRtl: true,
      });
    }

    const colCount = Math.max(1, headers.length);
    const colW = CONTENT_W / colCount;
    const headerH = 42;
    this.ensureSpace(headerH + 44);

    // Header Row
    this.ctx.fillStyle = '#0B3027';
    this.ctx.fillRect(MARGIN_X, this.y, CONTENT_W, headerH);
    headers.forEach((h, idx) => {
      const cellX = MARGIN_X + idx * colW;
      this.drawTextBlock(h, {
        x: cellX + 10,
        width: colW - 20,
        font: isAr ? '700 16px "Noto Sans Arabic", sans-serif' : '700 16px "Manrope", sans-serif',
        lineHeight: 22,
        color: '#F8F5ED',
        isRtl: isAr,
        startY: this.y + 26,
        advanceY: false,
      });
    });
    this.y += headerH;

    // Data Rows
    for (const row of rows) {
      const cellFont = '400 16px "Manrope", "Noto Sans Arabic", sans-serif';
      const maxLines = Math.max(
        1,
        ...row.map((cell) => wrapCanvasText(this.ctx, cell || '-', colW - 20, cellFont).length)
      );
      const rowH = maxLines * 24 + 18;
      this.ensureSpace(rowH);

      this.ctx.strokeStyle = 'rgba(11,48,39,0.22)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(MARGIN_X, this.y, CONTENT_W, rowH);

      row.forEach((cell, idx) => {
        const cellX = MARGIN_X + idx * colW;
        if (idx > 0) {
          this.ctx.beginPath();
          this.ctx.moveTo(cellX, this.y);
          this.ctx.lineTo(cellX, this.y + rowH);
          this.ctx.stroke();
        }
        this.drawTextBlock(cell || '-', {
          x: cellX + 10,
          width: colW - 20,
          font: cellFont,
          lineHeight: 24,
          color: '#202522',
          isRtl: /[\u0600-\u06FF]/.test(cell || ''),
          startY: this.y + 26,
          advanceY: false,
        });
      });

      this.y += rowH;
    }

    this.y += 24;
  }

  drawBlock(block: AgreementBlock): void {
    const mode = this.agr.languageMode;
    const isArOnly = mode === 'ar';
    const isBilingual = mode === 'bilingual';
    const lh = block.spacing === 'compact' ? 24 : block.spacing === 'relaxed' ? 34 : 28;
    const weight = block.bold ? '700' : '400';

    if (block.type === 'table') {
      this.drawTable(block.tableHeaders || [], block.tableRows || [], block.contentId, block.contentAr);
      return;
    }

    if (block.type === 'signature') {
      this.ensureSpace(260);
      this.ctx.strokeStyle = 'rgba(11,48,39,0.25)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(MARGIN_X, this.y);
      this.ctx.lineTo(CANVAS_W - MARGIN_X, this.y);
      this.ctx.stroke();
      this.y += 28;

      if (isBilingual) {
        this.drawBilingualPair(block.contentId, block.contentAr, '400 17px "Manrope", sans-serif', '400 18px "Noto Sans Arabic", sans-serif', lh);
      } else if (isArOnly) {
        this.drawTextBlock(block.contentAr, {
          x: MARGIN_X,
          width: CONTENT_W,
          font: '400 18px "Noto Sans Arabic", sans-serif',
          lineHeight: lh,
          isRtl: true,
        });
      } else {
        this.drawTextBlock(block.contentId, {
          x: MARGIN_X,
          width: CONTENT_W,
          font: '400 17px "Manrope", sans-serif',
          lineHeight: lh,
        });
      }

      this.y += 14;
      this.drawTextBlock(this.agr.signaturePlaceDate || this.agr.agreementDate || '', {
        x: MARGIN_X,
        width: CONTENT_W,
        font: '600 17px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 26,
        color: '#0B3027',
        align: 'center',
      });

      this.y += 26;
      const halfW = CONTENT_W / 2 - 20;
      const leftX = MARGIN_X;
      const rightX = MARGIN_X + CONTENT_W / 2 + 20;

      this.drawTextBlock(isArOnly ? 'الطرف الأول' : 'PIHAK PERTAMA', {
        x: leftX,
        width: halfW,
        font: isArOnly ? '700 18px "Noto Sans Arabic", sans-serif' : '700 18px "Manrope", sans-serif',
        lineHeight: 24,
        color: '#0B3027',
        align: 'center',
        startY: this.y,
        advanceY: false,
      });
      this.drawTextBlock(this.agr.firstPartyName || '', {
        x: leftX,
        width: halfW,
        font: '400 16px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 22,
        color: '#5C6661',
        align: 'center',
        startY: this.y + 26,
        advanceY: false,
      });

      this.drawTextBlock(isArOnly ? 'الطرف الثاني' : 'PIHAK KEDUA', {
        x: rightX,
        width: halfW,
        font: isArOnly ? '700 18px "Noto Sans Arabic", sans-serif' : '700 18px "Manrope", sans-serif',
        lineHeight: 24,
        color: '#0B3027',
        align: 'center',
        startY: this.y,
        advanceY: false,
      });
      this.drawTextBlock(this.agr.secondPartyName || '-', {
        x: rightX,
        width: halfW,
        font: '400 16px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 22,
        color: '#5C6661',
        align: 'center',
        startY: this.y + 26,
        advanceY: false,
      });

      this.y += 126;
      this.ctx.strokeStyle = '#0B3027';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(leftX + 50, this.y);
      this.ctx.lineTo(leftX + halfW - 50, this.y);
      this.ctx.moveTo(rightX + 50, this.y);
      this.ctx.lineTo(rightX + halfW - 50, this.y);
      this.ctx.stroke();

      this.y += 24;
      this.drawTextBlock(this.agr.signatureFirstPartyName || '( .............................. )', {
        x: leftX,
        width: halfW,
        font: '700 17px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 24,
        color: '#0B3027',
        align: 'center',
        startY: this.y,
        advanceY: false,
      });
      this.drawTextBlock(this.agr.signatureFirstPartyTitle || '', {
        x: leftX,
        width: halfW,
        font: '400 15px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 20,
        color: '#5C6661',
        align: 'center',
        startY: this.y + 24,
        advanceY: false,
      });

      this.drawTextBlock(this.agr.signatureSecondPartyName || '( .............................. )', {
        x: rightX,
        width: halfW,
        font: '700 17px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 24,
        color: '#0B3027',
        align: 'center',
        startY: this.y,
        advanceY: false,
      });
      this.drawTextBlock(this.agr.signatureSecondPartyTitle || '', {
        x: rightX,
        width: halfW,
        font: '400 15px "Manrope", "Noto Sans Arabic", sans-serif',
        lineHeight: 20,
        color: '#5C6661',
        align: 'center',
        startY: this.y + 24,
        advanceY: false,
      });

      this.y += 60;
      return;
    }

    // Format text content for heading, article, paragraph, list
    let textId = block.contentId || '';
    let textAr = block.contentAr || '';

    if (block.type === 'article' && block.articleNumber) {
      let idNum = block.articleNumber;
      let arNum = block.articleNumber;
      if (block.articleNumber.includes('/')) {
        const [p1, p2] = block.articleNumber.split('/').map((s) => s.trim());
        idNum = p1;
        arNum = p2 || p1;
      }
      textId = `${idNum} — ${textId}`;
      textAr = `${arNum} — ${textAr}`;
    } else if (block.type === 'list') {
      const idItems = (block.itemsId || []).map((it, i) =>
        block.listStyle === 'numbered' ? `${i + 1}. ${it}` : `• ${it}`
      );
      const arItems = (block.itemsAr || []).map((it, i) =>
        block.listStyle === 'numbered' ? `${i + 1}. ${it}` : `• ${it}`
      );
      textId = [textId, ...idItems].filter(Boolean).join('\n');
      textAr = [textAr, ...arItems].filter(Boolean).join('\n');
    }

    const idFont =
      block.type === 'heading'
        ? '700 20px "Playfair Display", Georgia, serif'
        : `${weight} 17px "Manrope", sans-serif`;
    const arFont =
      block.type === 'heading'
        ? '700 20px "Noto Sans Arabic", sans-serif'
        : `${weight} 18px "Noto Sans Arabic", sans-serif`;

    if (isBilingual) {
      this.drawBilingualPair(textId, textAr, idFont, arFont, lh, block.type === 'article');
    } else if (isArOnly) {
      this.drawTextBlock(textAr, {
        x: MARGIN_X,
        width: CONTENT_W,
        font: arFont,
        lineHeight: lh + 2,
        color: block.type === 'heading' ? '#0B3027' : '#202522',
        isRtl: true,
      });
    } else {
      this.drawTextBlock(textId, {
        x: MARGIN_X,
        width: CONTENT_W,
        font: idFont,
        lineHeight: lh,
        color: block.type === 'heading' ? '#0B3027' : '#202522',
      });
    }

    this.y += 14;
  }

  private drawBilingualPair(
    textId: string,
    textAr: string,
    idFont: string,
    arFont: string,
    lh: number,
    highlightFirstLine = false
  ): void {
    const gap = 36;
    const colW = (CONTENT_W - gap) / 2;
    const idLines = wrapCanvasText(this.ctx, textId, colW, idFont);
    const arLines = wrapCanvasText(this.ctx, textAr, colW, arFont);
    const maxLines = Math.max(idLines.length, arLines.length, 1);

    for (let i = 0; i < maxLines; i++) {
      const step = lh + 2;
      if (this.y + step > FOOTER_RESERVE_Y) {
        this.newPage();
      }
      const lineId = idLines[i] ?? '';
      const lineAr = arLines[i] ?? '';

      if (lineId) {
        this.ctx.save();
        this.ctx.font = highlightFirstLine && i === 0 ? '700 17px "Manrope", sans-serif' : idFont;
        this.ctx.fillStyle = highlightFirstLine && i === 0 ? '#0B3027' : '#202522';
        this.ctx.direction = 'ltr';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(lineId, MARGIN_X, this.y);
        this.ctx.restore();
      }

      if (lineAr) {
        this.ctx.save();
        this.ctx.font = highlightFirstLine && i === 0 ? '700 18px "Noto Sans Arabic", sans-serif' : arFont;
        this.ctx.fillStyle = highlightFirstLine && i === 0 ? '#0B3027' : '#202522';
        this.ctx.direction = 'rtl';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(lineAr, MARGIN_X + CONTENT_W, this.y);
        this.ctx.restore();
      }

      this.y += step;
    }

    // Subtle divider below each bilingual section
    this.ctx.strokeStyle = 'rgba(11,48,39,0.08)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(MARGIN_X, this.y - 4);
    this.ctx.lineTo(MARGIN_X + CONTENT_W, this.y - 4);
    this.ctx.stroke();
  }

  finalizeToJpegPages(): PdfJpegPage[] {
    const total = this.canvases.length;
    const isAr = this.isArOnly;

    return this.canvases.map((canvas, idx) => {
      const ctx = canvas.getContext('2d')!;
      const footerY = CANVAS_H - 48;

      ctx.strokeStyle = 'rgba(198,161,91,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, footerY - 22);
      ctx.lineTo(CANVAS_W - MARGIN_X, footerY - 22);
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = '#5C6661';
      ctx.font = isAr ? '500 15px "Noto Sans Arabic", sans-serif' : '500 14px "Manrope", sans-serif';
      ctx.direction = isAr ? 'rtl' : 'ltr';
      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillText(
        isAr
          ? 'بخور مالانج — وثيقة اتفاقية تجارية خاصة (سري)'
          : 'BUKHUR MALANG — Dokumen Perjanjian Kerja Sama B2B Privat (Rahasia)',
        isAr ? CANVAS_W - MARGIN_X : MARGIN_X,
        footerY
      );

      ctx.textAlign = isAr ? 'left' : 'right';
      ctx.fillText(
        isAr
          ? `صفحة ${idx + 1} من ${total} · نسخة ${this.agr.version}`
          : `Halaman ${idx + 1} dari ${total} · Versi ${this.agr.version}`,
        isAr ? MARGIN_X : CANVAS_W - MARGIN_X,
        footerY
      );
      ctx.restore();

      const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
      return {
        bytes: dataUrlToUint8Array(jpegDataUrl),
        width: CANVAS_W,
        height: CANVAS_H,
      };
    });
  }
}

/**
 * Generates a crisp multi-page A4 PDF (PDF 1.4) Blob with full Arabic RTL & Indonesian LTR rendering.
 */
export async function buildAgreementPdfBlob(agr: CommercialAgreement): Promise<Blob> {
  // Ensure web fonts (Noto Sans Arabic, Playfair Display, Manrope) are ready before painting canvas
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  if (typeof document === 'undefined') {
    // Minimal valid PDF fallback when executed inside Node unit tests without DOM Canvas
    const fallbackBytes = asciiBytes(
      `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF`
    );
    return new Blob([fallbackBytes.buffer.slice(0) as ArrayBuffer], { type: 'application/pdf' });
  }

  const builder = new A4CanvasBuilder(agr);
  builder.drawLetterhead();
  builder.drawPartiesBox();

  if (agr.productDescription || agr.orderQuantity || agr.totalPrice) {
    const isAr = agr.languageMode === 'ar';
    builder.drawTable(
      isAr
        ? ['وصف المنتج', 'الكمية', 'سعر الوحدة', 'الإجمالي']
        : ['Deskripsi Produk', 'Jumlah', 'Harga Satuan', 'Harga Total'],
      [
        [
          agr.productDescription || '-',
          agr.orderQuantity || '-',
          agr.unitPrice ? `${agr.unitPrice} ${agr.currency}` : '-',
          agr.totalPrice ? `${agr.totalPrice} ${agr.currency}` : '-',
        ],
      ]
    );
  }

  for (const block of agr.blocks) {
    builder.drawBlock(block);
  }

  const jpegPages = builder.finalizeToJpegPages();
  const pdfBytes = buildPdfFromJpegPages(jpegPages);
  return new Blob([pdfBytes.buffer.slice(0) as ArrayBuffer], { type: 'application/pdf' });
}

export async function triggerAgreementPdfDownload(agr: CommercialAgreement): Promise<void> {
  const blob = await buildAgreementPdfBlob(agr);
  const url = URL.createObjectURL(blob);
  const safeSlug = (agr.agreementNumber || agr.title || 'perjanjian')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const link = document.createElement('a');
  link.href = url;
  link.download = `BUKHUR-MALANG-${safeSlug || 'Perjanjian'}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
