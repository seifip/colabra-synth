// Lightweight noise injection utilities for CSV realism

function splitCsvLine(line) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      // Double quote escape
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells;
}

function joinCsvLine(cells) {
  return cells
    .map((c) => {
      if (c.includes(',') || c.includes('"')) {
        return '"' + c.replace(/"/g, '""') + '"';
      }
      return c;
    })
    .join(',');
}

export function injectCsvNoise(csvText, level = 'none', rng) {
  if (level === 'none') return csvText;
  const r = rng?.random?.bind(rng) || Math.random;

  const probs = {
    low: { pBlank: 0.005, pSpace: 0.01 },
    med: { pBlank: 0.02, pSpace: 0.04 },
    high: { pBlank: 0.05, pSpace: 0.08 },
  };
  const p = probs[level] || probs.low;

  const lines = csvText.split(/\r?\n/);
  if (lines.length <= 1) return csvText;
  const header = lines[0];
  const body = lines.slice(1);

  const out = [header];
  for (const line of body) {
    if (!line.trim()) { out.push(line); continue; }
    const cells = splitCsvLine(line);
    for (let i = 0; i < cells.length; i++) {
      // leave first column alone more often (keys)
      const base = i === 0 ? 0.5 : 1;
      if (r() < p.pBlank * base) {
        cells[i] = '';
      } else if (r() < p.pSpace * base) {
        cells[i] = cells[i] + ' ';
      }
    }
    out.push(joinCsvLine(cells));
  }
  return out.join('\n');
}

