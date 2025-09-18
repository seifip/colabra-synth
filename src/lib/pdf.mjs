import fs from 'node:fs';
import PDFDocument from 'pdfkit';

export async function writePdf(targetPath, { title, text, scenario } = {}) {
  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'LETTER' });
    const stream = fs.createWriteStream(targetPath);
    doc.pipe(stream);

    // Light watermark in severe scenarios
    try {
      if (scenario?.severity === 'severe') {
        doc.save();
        doc.fillColor('gray', 0.2);
        doc.fontSize(50);
        doc.rotate(35, { origin: [300, 400] });
        doc.opacity(0.1);
        doc.text('CONFIDENTIAL — DRAFT', 100, 200, { align: 'center' });
        doc.opacity(1).rotate(-35);
        doc.restore();
      }
    } catch {}

    if (title) {
      doc.fontSize(20).text(title, { align: 'left' });
      doc.moveDown();
    }

    doc.fontSize(11);
    const paragraphs = text.split(/\n{2,}/);
    for (const p of paragraphs) {
      doc.text(p.replace(/\s+$/g, ''), { align: 'left' });
      doc.moveDown(0.8);
    }

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}
