import fs from 'node:fs/promises';
import { Document, Packer, Paragraph, HeadingLevel, TextRun, Table, TableRow, TableCell, WidthType } from 'docx';

function parseTextToBlocks(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  for (const line of lines) {
    if (/^#{1,3}\s+/.test(line)) {
      const level = (line.match(/^#+/)[0] || '#').length;
      const content = line.replace(/^#{1,3}\s+/, '').trim();
      blocks.push({ type: 'heading', level, content });
    } else if (/^\s*[-*]\s+/.test(line)) {
      blocks.push({ type: 'bullet', content: line.replace(/^\s*[-*]\s+/, '').trim() });
    } else if (line.trim() === '') {
      blocks.push({ type: 'blank' });
    } else {
      blocks.push({ type: 'para', content: line.trim() });
    }
  }
  return blocks;
}

export async function writeDocx(targetPath, { title, text, scenario } = {}) {
  const blocks = parseTextToBlocks(text);

  const children = [];
  if (title) {
    children.push(new Paragraph({ text: title, heading: HeadingLevel.TITLE }));
  }

  for (const b of blocks) {
    if (b.type === 'heading') {
      const heading = b.level === 1 ? HeadingLevel.HEADING_1 : b.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3;
      children.push(new Paragraph({ text: b.content, heading }));
    } else if (b.type === 'bullet') {
      children.push(new Paragraph({ text: b.content, bullet: { level: 0 } }));
    } else if (b.type === 'blank') {
      children.push(new Paragraph({ text: '' }));
    } else if (b.type === 'para') {
      children.push(new Paragraph({ children: [ new TextRun({ text: b.content }) ] }));
    }
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  const buffer = await Packer.toBuffer(doc);
  await fs.writeFile(targetPath, buffer);
}
