import fs from 'node:fs/promises';
import path from 'node:path';

export async function emitTruth({ outDir, seed, args, profile, scenario, manifest, results }) {
  const truth = {
    seed,
    args: {
      count: args._?.[0] ?? args.count,
      desc: args.desc || '',
      model: args.model,
      preset: args.preset,
      scenario: String(args.scenario || ''),
      severity: args.severity,
      noise: args.noise,
      jurisdictions: args.jurisdictions || '',
      currencies: args.currencies || '',
      langs: args.langs || '',
      concurrency: args.concurrency,
    },
    profile,
    scenario,
    manifest: manifest.items.map((it) => ({ section: it.section, title: it.title, fileName: it.fileName, kind: it.kind, ext: it.ext, lang: it.lang })),
    sections: Array.from(manifest.sections),
    results,
  };

  const truthPath = path.join(outDir, 'truth.json');
  const tasksPath = path.join(outDir, 'tasks.md');

  await fs.writeFile(truthPath, JSON.stringify(truth, null, 2), 'utf8');

  const tasksMd = ['Tasks for DD AI', '================', '', ...scenario.tasks.map((t, i) => `${i + 1}. ${t}`), ''].join('\n');
  await fs.writeFile(tasksPath, tasksMd, 'utf8');
}

