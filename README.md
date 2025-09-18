Colabra Synth — Synthetic M&A Data Room Generator
=================================================

Generate a fake but highly realistic M&A data room locally with CSV, DOCX, and PDF documents using the Vercel AI SDK with the OpenAI API.

Quick start
-----------

- Requirements: Node.js 22+ and an OpenAI API key in `OPENAI_API_KEY`.
- Install dependencies:
  - pnpm: `pnpm install`
  - npm: `npm install`
- Generate:
  - pnpm script: `pnpm synth 1000 --desc "US SaaS company, 200 employees" --out data-room`
  - direct: `node src/cli.mjs 1000 --desc "US SaaS company, 200 employees" --out data-room`
  - via bin: `pnpm exec colabra-synth 1000 --desc "..."`

CLI usage
---------

`colabra-synth <count> [--desc <text>] [--out <dir>] [--model <name>] [--concurrency <n>] [--preset <mode>] [--scenario <list>] [--severity <lvl>] [--noise <lvl>] [--jurisdictions <list>] [--currencies <list>] [--langs <list>] [--seed <n>] [--no-truth]`

- `count` (required): Total files to generate (e.g., 1000)
- `--desc`: Optional company description (industry, size, country, etc.)
- `--out`: Output directory (default: `data-room`)
- `--model`: OpenAI model name via Vercel AI SDK provider (default: `gpt-5`)
- `--concurrency`: Parallel generations (default: 4)
- `--preset`: `comprehensive` (default) or `lite`. Comprehensive front-loads a curated set of risk- and compliance-heavy docs (sanctions/PEP, export controls, antitrust, EHS, leases, debt, etc.).
- `--scenario`: Comma list of stressors, default: `sanctions,pep,export,ip,privacy,antitrust,revrec,leases,ehs,debt,rpts`
- `--severity`: Red flag density: `mild|moderate|severe` (default: `moderate`)
- `--noise`: Data/format noise for CSVs: `none|low|med|high` (default: `low`)
- `--jurisdictions`: Comma list to shape docs (e.g., `US,UK,DE`)
- `--currencies`: Comma list to use across docs (e.g., `USD,EUR,GBP`)
- `--langs`: Comma list of languages (e.g., `en,de,fr`); a subset of docs may be generated in non-English
- `--seed`: Seed for reproducibility
- `--no-truth`: Skip writing `truth.json` and `tasks.md`

Environment
-----------

Set your OpenAI API key (auto-loaded from `.env`):

```
export OPENAI_API_KEY="sk-..."
```

Alternatively, create a `.env` file in the project root with:

```
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-5
```

Optionally customize API base URL or model via env:

```
export OPENAI_BASE_URL="https://api.openai.com/v1"
export OPENAI_MODEL="gpt-5"
```

What it creates
---------------

- A realistic data room structure across Legal, Financial, HR, Tax, IP, Compliance, Operations, and more
- CSV files (e.g., AR aging, cap table), DOCX (e.g., agreements, memos), and PDF (e.g., audits, policies)
- Detailed progress bar and step-by-step logging to the terminal

Depth of coverage (comprehensive preset)
---------------------------------------

- Sanctions & PEP screening results and AML/KYC program overview
- Export control classification matrix and denied-party screening type outputs
- Customer concentration, deferred revenue rollforward, leases (ASC 842), debt & covenants
- Litigation dockets, related-party transactions, antitrust/competition assessment
- Tax attributes (NOLs/credits), transfer pricing master/local file summary
- IP litigation, SBOM/open-source inventory, vulnerability scan and pentest summaries
- ROPA and DPIA registers, GDPR readiness, privacy program
- Insurance policies, real estate/lease abstracts, EHS compliance summary
- Pricing/discount policy, vendor risk and operational inventories

Truth + tasks
-------------

- Writes `truth.json` with your input flags, RNG seed, scenario anchors, and the generated manifest.
- Writes `tasks.md` with 10 evaluation prompts to stress-test a buy-side DD AI (extraction, reasoning, reconciliation).

Notes
-----

- This tool uses the latest Vercel AI SDK (`ai`, `@ai-sdk/openai`) for all synthetic content. You can change `--model` to your preferred model.
- Generation for large counts like 1000 files takes time and API quota; adjust `--concurrency` to suit your limits.

Node & package manager
----------------------

- The project declares Node `>=22` in `package.json` (`engines.node`). If you use `proto`, it will pick this up.
- `packageManager` is set to `pnpm@^9`, so `pnpm` is recommended.
