import fs from 'node:fs/promises';
import { injectCsvNoise } from './noise.mjs';

export async function writeCSV(targetPath, csvText, { noise = 'none', rng } = {}) {
  // Ensure no code fences or markdown sneaks in
  const cleaned = csvText
    .replace(/^```[a-zA-Z]*\n?/g, '')
    .replace(/```\s*$/g, '')
    .trim();
  const noised = injectCsvNoise(cleaned, noise, rng);
  await fs.writeFile(targetPath, noised, 'utf8');
}
