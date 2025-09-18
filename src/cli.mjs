#!/usr/bin/env node
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import ora from 'ora';
import { MultiBar } from 'cli-progress';
import pLimit from 'p-limit';
import consola from 'consola';

import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';

import { buildManifest } from './lib/taxonomy.mjs';
import { writeCSV } from './lib/csv.mjs';
import { writeDocx } from './lib/docx.mjs';
import { writePdf } from './lib/pdf.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function sanitizeFilename(name) {
  return name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim();
}

function roleForSection(section) {
  switch (section) {
    case '02 - Financial':
      return 'the Corporate Controller/FP&A Manager at the target company';
    case '03 - Legal':
      return 'the General Counsel (or external counsel) of the target company';
    case '04 - Tax':
      return 'the Tax Manager of the target company';
    case '05 - HR':
      return 'the HR Director of the target company';
    case '06 - IP':
      return 'the IP Counsel of the target company';
    case '07 - Product & Security':
      return 'the Security Lead/VP of Engineering at the target company';
    case '08 - Compliance & Privacy':
      return 'the Compliance Officer / Data Protection Officer of the target company';
    case '09 - Operations':
      return 'the Operations Manager of the target company';
    case '10 - Commercial':
      return 'the Head of Sales / RevOps of the target company';
    default:
      return 'the Corp Dev lead / Chief of Staff at the target company';
  }
}

function systemPrompt(section, kind, scenario, lang = 'en') {
  const role = roleForSection(section);
  const base = `You are ${role} preparing realistic due diligence materials for an M&A virtual data room. Use the provided company profile as ground truth. Produce content that is plausible, coherent, and internally consistent across dates, units, currencies, and naming. Fabricate all data; do not use or infer any real PII or real company identities. If a scenario context is provided, incorporate it thoughtfully. Target language: ${lang}. Preferred currencies: ${(scenario?.currencies||['USD']).join(', ')}`;
  const csvRules = `Output only raw CSV with a single header row and data rows; no markdown, no explanations, no code fences. Use commas as delimiters, quote fields with commas, and avoid trailing commas. Ensure row counts and totals are reasonable.`;
  const docRules = `Output plain text only (no code fences or markdown). Use clear headings with concise paragraphs and bullet lists where appropriate.`;
  const formatRule = `Ensure the output strictly matches the requested format.`;
  return kind === 'csv'
    ? `${base} ${csvRules} ${formatRule}`
    : `${base} ${docRules} ${formatRule}`;
}

async function main() {
  const argv = yargs(hideBin(process.argv))
    .scriptName('colabra-synth')
    .usage('$0 <count> [options]')
    .positional('count', { describe: 'Total files to generate', type: 'number', demandOption: true })
    .option('desc', { alias: 'd', describe: 'Company description (industry, size, country, etc.)', type: 'string' })
    .option('out', { alias: 'o', describe: 'Output directory', type: 'string', default: 'data-room' })
    .option('model', { alias: 'm', describe: 'OpenAI model name', type: 'string', default: process.env.OPENAI_MODEL || 'gpt-5' })
    .option('concurrency', { alias: 'c', describe: 'Parallel generations', type: 'number', default: 4 })
    .option('verbose', { alias: 'v', describe: 'Verbose logging (log each file)', type: 'boolean', default: false })
    .option('preset', { alias: 'p', describe: 'Generation preset: comprehensive|lite', type: 'string', default: 'comprehensive' })
    .option('scenario', { alias: 's', describe: 'Comma-separated scenarios (e.g., sanctions,pep,export,ip,privacy,antitrust,revrec,leases,ehs,debt,rpts)', type: 'string', default: 'sanctions,pep,export,ip,privacy,antitrust,revrec,leases,ehs,debt,rpts' })
    .option('severity', { describe: 'Red flag density: mild|moderate|severe', type: 'string', choices: ['mild','moderate','severe'], default: 'moderate' })
    .option('noise', { describe: 'Formatting/data noise: none|low|med|high', type: 'string', choices: ['none','low','med','high'], default: 'low' })
    .option('jurisdictions', { alias: 'j', describe: 'Comma-separated jurisdictions (e.g., US,UK,DE,AE)', type: 'string' })
    .option('currencies', { alias: 'u', describe: 'Comma-separated currencies (e.g., USD,EUR,GBP)', type: 'string' })
    .option('langs', { alias: 'l', describe: 'Comma-separated languages (e.g., en,de,fr,es)', type: 'string' })
    .option('seed', { describe: 'Random seed for reproducibility', type: 'number' })
    .option('no-truth', { describe: 'Do not emit truth.json/tasks.md', type: 'boolean', default: false })
    .help()
    .parse();

  const count = argv._[0] ?? argv.count;
  if (!count || isNaN(count) || count <= 0) {
    consola.error('Please provide a positive number of files to generate.');
    process.exit(1);
  }

  const outDir = path.resolve(process.cwd(), argv.out);
  ensureDir(outDir);

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    consola.error('Missing OPENAI_API_KEY in environment.');
    consola.info('Export it: export OPENAI_API_KEY="sk-..."');
    process.exit(1);
  }

  const openai = createOpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL,
  });

  const modelName = argv.model;
  const model = openai(modelName);

  const spinner = ora({ text: 'Analyzing target company profile...', color: 'cyan' }).start();

  let companyProfile = 'Generic mid-market company';
  try {
    const prompt = `Given the following company description, write a concise 150-250 word profile capturing business model, scale, products, markets, key risks, and M&A diligence focus areas.\n\nDescription: ${argv.desc || 'None provided'}\n\nOutput in plain text without markdown.`;
    const result = await generateText({ model, maxTokens: 300, prompt });
    companyProfile = result.text.trim();
    spinner.succeed('Company profile generated.');
  } catch (err) {
    spinner.fail('Failed to generate company profile. Using a generic profile.');
    consola.warn(err?.message || err);
  }

  // Build scenario & RNG
  const { createRNG } = await import('./lib/random.mjs');
  const { buildScenario } = await import('./lib/scenarios.mjs');
  const rng = createRNG(typeof argv.seed === 'number' ? argv.seed : Math.floor(Math.random() * 1e9));
  const scenario = buildScenario({
    scenarios: String(argv.scenario || '').split(',').map(s => s.trim()).filter(Boolean),
    severity: argv.severity,
    noise: argv.noise,
    jurisdictions: (argv.jurisdictions || '').split(',').map(s => s.trim()).filter(Boolean),
    currencies: (argv.currencies || '').split(',').map(s => s.trim()).filter(Boolean),
    langs: (argv.langs || '').split(',').map(s => s.trim()).filter(Boolean),
    seed: rng.seed,
  });

  consola.start('Building realistic data room manifest...');
  const manifest = buildManifest({ count, description: argv.desc || '', profile: companyProfile, preset: argv.preset, rng, scenario });
  consola.success(`Planned ${manifest.items.length} documents across ${manifest.sections.size} sections.`);

  // Prepare output subfolders per section
  for (const section of manifest.sections) {
    ensureDir(path.join(outDir, section));
  }

  const bar = new MultiBar({
    clearOnComplete: false,
    hideCursor: true,
    format: '{bar} {percentage}% | {value}/{total} | {name}',
    barsize: 30,
  });
  const progress = bar.create(manifest.items.length, 0, { name: 'Generating files' });

  const limit = pLimit(argv.concurrency);
  const results = { ok: 0, fail: 0 };

  const tasks = manifest.items.map((spec, idx) => limit(async () => {
    const sectionDir = path.join(outDir, spec.section);
    const baseName = sanitizeFilename(spec.fileName ?? spec.name ?? spec.title ?? 'Document');
    const targetPath = path.join(sectionDir, `${baseName}.${spec.ext}`);

    try {
      const sys = systemPrompt(spec.section, spec.kind, scenario, spec.lang || 'en');

      const basePrompt = spec.prompt(companyProfile, scenario);
      const prompt = `${basePrompt}\n\nScenario Context (use where relevant):\n${scenario.context}\n\nJurisdictions: ${scenario.jurisdictions.join(', ') || 'US'}\nCurrencies: ${scenario.currencies.join(', ') || 'USD'}\nLanguage for this document: ${spec.lang || 'en'}`;

      const result = await generateText({ model, system: sys, maxTokens: spec.maxTokens ?? 1500, prompt });
      const text = result.text.trim();

      const noiseLevel = argv.noise;
      switch (spec.kind) {
        case 'csv':
          await writeCSV(targetPath, text, { noise: noiseLevel, rng });
          break;
        case 'docx':
          await writeDocx(targetPath, { title: spec.title, text, scenario });
          break;
        case 'pdf':
          await writePdf(targetPath, { title: spec.title, text, scenario });
          break;
        default:
          throw new Error('Unknown kind: ' + spec.kind);
      }
      if (argv.verbose) {
        consola.success(`${spec.section}/${spec.fileName}.${spec.ext}`);
      }
      results.ok += 1;
    } catch (err) {
      results.fail += 1;
      const errMsg = err?.message || String(err);
      consola.error(`Failed [${idx + 1}/${manifest.items.length}] ${spec.section}/${spec.fileName}.${spec.ext}: ${errMsg}`);
    } finally {
      progress.increment(1);
    }
  }));

  await Promise.all(tasks);
  bar.stop();

  // Emit truth and tasks for evaluation
  if (!argv['no-truth']) {
    const { emitTruth } = await import('./lib/truth.mjs');
    await emitTruth({
      outDir,
      seed: rng.seed,
      args: argv,
      profile: companyProfile,
      scenario,
      manifest,
      results,
    });
  }

  consola.box(`Done. Success: ${results.ok}, Failed: ${results.fail}. Output: ${outDir}`);
}

main().catch((err) => {
  consola.error(err);
  process.exit(1);
});
