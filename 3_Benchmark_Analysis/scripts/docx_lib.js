// Shared helpers for building the Case Study 6 Word documents with docx-js
const fs = require("fs");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
        AlignmentType, LevelFormat, Footer, PageNumber, HeadingLevel, TabStopType } = D;

const W = 9746;                       // content width in DXA (A4, 0.75in margins)
const FONT = "Calibri", MONO = "Consolas";

function runs(text, base = {}) {      // **bold**, `code`, _italic_ inline markup
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: FONT, ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (t.startsWith("`")) out.push(new TextRun({ text: t.slice(1, -1), font: MONO, size: (base.size || 22) - 2, ...base, font: MONO }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, font: FONT, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: FONT, ...base }));
  return out;
}
const P = (t, o = {}) => new Paragraph({ children: runs(t, o.run), spacing: { after: o.after ?? 100, line: o.line ?? 264 },
  alignment: o.align, keepNext: o.keepNext, indent: o.indent });
const H1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t })] });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t })] });
const B = (t, level = 0) => new Paragraph({ numbering: { reference: "bul", level }, children: runs(t), spacing: { after: 50, line: 259 } });
const N = (t, ref = "num") => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), spacing: { after: 50, line: 259 } });

function code(lines) {                  // shaded monospace block, one paragraph per line
  return lines.map((l, i) => new Paragraph({
    children: [new TextRun({ text: l, font: MONO, size: 18 })],
    shading: { type: ShadingType.CLEAR, fill: "F1F5F7" },
    spacing: { after: 0, line: 240 }, indent: { left: 120, right: 120 },
    keepNext: i < lines.length - 1, keepLines: true }));
}

const border = { style: BorderStyle.SINGLE, size: 4, color: "B8C4C8" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(header, rows, widths, o = {}) {
  const sz = o.size || 19;
  const mk = (txt, w, head, shade) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders,
    shading: head ? { type: ShadingType.CLEAR, fill: "D6E7EA" } : (shade ? { type: ShadingType.CLEAR, fill: "F7FAFA" } : undefined),
    margins: { top: 40, bottom: 40, left: 90, right: 90 },
    children: [new Paragraph({ children: runs(String(txt), { size: sz, bold: head || undefined }), spacing: { after: 0, line: 240 },
                alignment: (o.center && o.center.includes(widths.indexOf(w))) ? AlignmentType.CENTER : undefined })] });
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, cantSplit: true, children: header.map((h, i) => mk(h, widths[i], true)) }),
           ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => mk(c, widths[i], false, ri % 2 === 1)) }))] });
}

function pngSize(p) { const b = fs.readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
function figure(path, widthIn, caption) {
  const { w, h } = pngSize(path);
  const wpx = Math.round(widthIn * 96), hpx = Math.round(wpx * h / w);
  return [
    new Paragraph({ children: [new ImageRun({ type: "png", data: fs.readFileSync(path), transformation: { width: wpx, height: hpx },
      altText: { title: caption, description: caption, name: caption.slice(0, 30) } })],
      alignment: AlignmentType.CENTER, spacing: { before: 60, after: 20 }, keepNext: true }),
    new Paragraph({ children: runs(caption, { size: 18, italics: true, color: "444444" }), alignment: AlignmentType.CENTER, spacing: { after: 140 } })];
}

function build(file, { title, children }) {
  const doc = new Document({
    creator: "Case Study 6", title,
    styles: {
      default: { document: { run: { font: FONT, size: 22 } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: FONT, size: 30, bold: true, color: "0F4C5C" }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: FONT, size: 25, bold: true, color: "1B6F7A" }, paragraph: { spacing: { before: 160, after: 70 }, keepNext: true, outlineLevel: 1 } },
        { id: "Title", name: "Title", basedOn: "Normal", quickFormat: true,
          run: { font: FONT, size: 44, bold: true, color: "0F4C5C" }, paragraph: { spacing: { before: 0, after: 60 }, keepNext: true } },
      ] },
    numbering: { config: [
      { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 500, hanging: 260 } } } },
                                   { level: 1, format: LevelFormat.BULLET, text: "\u2013", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 900, hanging: 260 } } } }] },
      ...["num", "num2", "num3"].map(r => ({ reference: r, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 500, hanging: 320 } } } }] })) ] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1080, bottom: 1000, left: 1080, right: 1080 } } },
      footers: { default: new Footer({ children: [new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: W }],
        children: [new TextRun({ text: title, size: 17, color: "666666", font: FONT }), new TextRun({ text: "\tPage ", size: 17, color: "666666", font: FONT }),
                   new TextRun({ children: [PageNumber.CURRENT], size: 17, color: "666666", font: FONT })] })] }) },
      children }] });
  return Packer.toBuffer(doc).then(buf => fs.writeFileSync(file, buf));
}
module.exports = { P, H1, H2, B, N, code, table, figure, build, runs, W, D };
