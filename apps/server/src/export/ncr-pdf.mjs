/**
 * The non-compliance report as a PDF (Tatenda, 17 Nov 2026: "no download
 * option available ... just incase of audit we can just download these and
 * send to WorkSafe"). The same content as the HTML report
 * (packages/checksheets/lib/render-report.mjs), A4 portrait, on the Assure
 * Safety letterhead, drawn with the same fonts and colours as the check sheet PDF.
 */

import PDFDocument from 'pdfkit';
import { existsSync } from 'fs';
import { pdfText, wrap } from './checksheet-pdf.mjs';

const C = { teal: '#006666', tealDark: '#004D4D', ink: '#111111', muted: '#666666', rule: '#BFBFBF', head: '#D9D9D9', key: '#F2F4F4', red: '#C00000', green: '#00B050' };
const F = { r: 'Helvetica', b: 'Helvetica-Bold', i: 'Helvetica-Oblique' };
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString('en-NZ', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Pacific/Auckland' }) : '');

/**
 * @param {{ job, items }} data as nonComplianceData() returns it
 * @returns {Promise<Buffer>}
 */
export function renderNonCompliancePdf({ job, items }, { logoPath = null, company = null, preparedAt = new Date(), compress = true } = {}) {
  const doc = new PDFDocument({
    size: 'A4', margins: { top: 34, bottom: 40, left: 34, right: 34 }, bufferPages: true, compress,
    info: {
      Title: pdfText(`Non-compliance report - ${job.client} - ${job.location ?? ''} - job ${job.id}`),
      Author: 'Assure Safety', Subject: 'Non-compliance report', Creator: 'Assure Safety portal',
    },
  });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((res, rej) => { doc.on('end', () => res(Buffer.concat(chunks))); doc.on('error', rej); });

  const L = doc.page.margins.left;
  const W = doc.page.width - L - doc.page.margins.right;
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  let y = doc.page.margins.top;

  // ── letterhead ──
  const logoH = 44;
  if (logoPath && existsSync(logoPath)) {
    try { doc.image(logoPath, L, y, { height: logoH }); } catch { /* a bad image never blocks the report */ }
  }
  if (company) {
    [company.address, company.email, `${company.website}  ·  ${company.phone}`].filter(Boolean).forEach((t, k) =>
      doc.font(F.r).fontSize(8.5).fillColor('#222222').text(pdfText(t), L, y + 6 + k * 11, { width: W, align: 'right', lineBreak: false }));
  }
  y += logoH + 12;

  doc.font(F.b).fontSize(16).fillColor(C.tealDark).text('Non-compliance report', L, y, { lineBreak: false });
  y += 20;
  doc.font(F.r).fontSize(9.5).fillColor('#333333').text(pdfText(`WKS-17 location compliance check sheets  ·  job ${job.id}`), L, y, { lineBreak: false });
  y += 18;

  // ── key / value grid, two pairs a row ──
  const pairs = [['Client', job.client], ['Location', job.location], ['Address', job.address], ['Site visit', fmtDate(job.inspectedAt)],
    ['Compliance certifier', job.certifier], ['Stage', String(job.stage ?? '').replace(/_/g, ' ')]];
  const kw = 106, vw = W / 2 - kw; // "Compliance certifier" on one line
  for (let k = 0; k < pairs.length; k += 2) {
    const cells = pairs.slice(k, k + 2);
    const h = Math.max(...cells.map(([, v]) => wrap(doc, v ?? '', F.r, 9, vw - 8).length)) * 11 + 8;
    cells.forEach(([key, v], c) => {
      const x = L + c * (W / 2);
      doc.rect(x, y, kw, h).fillAndStroke(C.key, C.rule);
      doc.rect(x + kw, y, vw, h).fillAndStroke('#FFFFFF', C.rule);
      doc.font(F.b).fontSize(9).fillColor(C.ink).text(key, x + 4, y + 4, { width: kw - 8, lineBreak: false });
      wrap(doc, v ?? '', F.r, 9, vw - 8).forEach((t, n) => doc.font(F.r).fontSize(9).fillColor(C.ink).text(t, x + kw + 4, y + 4 + n * 11, { lineBreak: false }));
    });
    y += h;
  }
  y += 12;

  const para = (text, { font = F.r, size = 9.5, color = C.ink } = {}) => {
    for (const t of wrap(doc, text, font, size, W)) {
      if (y + size * 1.3 > bottom()) { doc.addPage(); y = doc.page.margins.top; }
      doc.font(font).fontSize(size).fillColor(color).text(t, L, y, { lineBreak: false });
      y += size * 1.3;
    }
  };

  if (!items.length) {
    para('No non-compliances recorded for this job.', { font: F.b, size: 11, color: C.green });
  } else {
    para("The following requirements were found not to be met at the site visit. Each is shown in the check sheet's own words, with the reason recorded and the corrective action raised. " + (job.conditionAllowed === false
      ? 'A compliance certificate cannot issue until every item is resolved; otherwise it is refused (regulation 6.23(2)).'
      : 'A compliance certificate cannot issue until every item is resolved or carried as a condition (regulations 6.24 and 13.39).'));
    y += 8;
    // ── the table ──
    const cols = [{ h: '#', w: 20 }, { h: 'Sheet / item', w: 92 }, { h: 'Requirement', w: 190 }, { h: 'Reason not met', w: 112 }];
    cols.push({ h: 'Corrective action', w: W - cols.reduce((n, c) => n + c.w, 0) });
    const size = 8.5, lh = 10.5, pad = 4;
    const header = () => {
      let x = L;
      for (const c of cols) {
        doc.rect(x, y, c.w, 16).fillAndStroke(C.head, C.rule);
        doc.font(F.b).fontSize(size).fillColor(C.ink).text(c.h, x + pad, y + 4, { width: c.w - 2 * pad, lineBreak: false });
        x += c.w;
      }
      y += 16;
    };
    header();
    items.forEach((it, k) => {
      const cell = (runs, w) => runs.flatMap((r) => (r.text ? wrap(doc, r.text, r.font ?? F.r, r.size ?? size, w - 2 * pad).map((t) => ({ t, ...r })) : []));
      const actions = (it.actions ?? []).length
        ? it.actions.flatMap((a) => [
          { text: `${a.severity ?? ''} ${a.description ?? ''}`.trim() },
          { text: `${a.dueDate ? `due ${fmtDate(a.dueDate)} · ` : ''}${String(a.status ?? '').replace(/_/g, ' ')}`, color: C.muted, size: 7.5 },
        ])
        : [{ text: 'to be agreed', color: C.muted }];
      const content = [
        [{ text: String(k + 1), font: F.b }],
        [{ text: it.sheet }, { text: `item ${it.number}`, color: C.muted, size: 7.5 }],
        [{ text: it.action }, ...(it.regulation ? [{ text: `reg ${it.regulation}`, color: C.muted, size: 7.5 }] : [])],
        [{ text: it.reason, color: C.red }, ...(it.comment ? [{ text: it.comment, color: C.muted, size: 7.5 }] : [])],
        actions,
      ].map((runs, c) => cell(runs, cols[c].w));
      // A row taller than what is left of the page continues on the next,
      // header repeated: nothing of a WorkSafe document is cut off.
      const total = Math.max(...content.map((l) => l.length));
      const fits = () => Math.floor((bottom() - y - 2 * pad) / lh);
      if (fits() < Math.min(total, 3)) { doc.addPage(); y = doc.page.margins.top; header(); }
      for (let from = 0; from < total;) {
        if (fits() < 1) { doc.addPage(); y = doc.page.margins.top; header(); }
        const n = Math.min(total - from, fits());
        const h = n * lh + 2 * pad;
        let x = L;
        content.forEach((lines, c) => {
          doc.rect(x, y, cols[c].w, h).strokeColor(C.rule).lineWidth(0.5).stroke();
          lines.slice(from, from + n).forEach((l, k) => doc.font(l.font ?? F.r).fontSize(l.size ?? size).fillColor(l.color ?? C.ink)
            .text(l.t, x + pad, y + pad + k * lh, { lineBreak: false }));
          x += cols[c].w;
        });
        y += h;
        from += n;
      }
    });
  }
  y += 14;
  para(`Prepared by ${job.certifier ?? ''}, ${fmtDate(preparedAt)}  ·  ${company?.email ?? ''}  ·  ${company?.phone ?? ''}`);

  // ── page numbers ──
  const range = doc.bufferedPageRange();
  for (let p = range.start; p < range.start + range.count; p++) {
    doc.switchToPage(p);
    doc.page.margins.bottom = 0; // the footer sits below the margin; never a new page for it
    doc.font(F.r).fontSize(7.5).fillColor(C.muted).text(pdfText(`Non-compliance report · job ${job.id} · page ${p + 1} of ${range.count}`),
      L, doc.page.height - 26, { width: W, align: 'right', lineBreak: false });
  }
  doc.end();
  return done;
}
