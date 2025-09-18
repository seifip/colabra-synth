import { createRNG, pick } from './random.mjs';

const DEFAULTS = {
  jurisdictions: ['US', 'UK', 'DE'],
  currencies: ['USD', 'EUR', 'GBP'],
  langs: ['en'],
};

const SCENARIO_TEMPLATES = {
  sanctions: (rng) => ({
    anchors: {
      entities: [
        { name: 'Orion Imports LLC', list: 'OFAC SDN', status: 'Possible Match', risk: 'High' },
        { name: 'Baltic Petrotrade OÜ', list: 'EU Consolidated', status: 'Review', risk: 'Medium' },
      ],
    },
    context: 'Include a small number of sanctions screening hits (true/false positives) across customers and vendors, with list names (OFAC/EU/UK/UN) and analyst notes.',
  }),
  pep: (rng) => ({
    anchors: {
      persons: [
        { name: 'Luca Marin', type: 'PEP', role: 'Former Deputy Minister', risk: 'Medium' },
      ],
    },
    context: 'Include PEP matches to synthetic individuals with titles and screening rationale.',
  }),
  export: (rng) => ({
    anchors: { eccn: ['5A002', 'EAR99'] },
    context: 'Include export control classifications (ECCN like 5A002), destinations, and license exceptions (ENC).',
  }),
  ip: (rng) => ({
    anchors: { ipFlags: ['FTO gap for Module X', 'lapse risk for Patent US-10,234,567'] },
    context: 'Surface IP litigation/claim risks and FTO gaps with remediation notes.',
  }),
  privacy: (rng) => ({
    anchors: { privacy: ['DPIA High risk entry for Biometrics', 'ROPA missing retention for Support Logs'] },
    context: 'Include GDPR ROPA/DPIA items with some high-risk entries and missing fields to stress privacy review.',
  }),
  antitrust: (rng) => ({
    anchors: { anti: ['Exclusivity clauses in Distributor Agreements', 'High share in Region West'] },
    context: 'Flag exclusivity/MFN and regional share concerns for competition assessment.',
  }),
  revrec: (rng) => ({
    anchors: { revrec: ['Variable consideration estimate method', 'Multi-element arrangements with modifications'] },
    context: 'Include aggressive revenue recognition edge cases with modifications and variable consideration.',
  }),
  leases: (rng) => ({
    anchors: { leases: ['ASC 842 short-term exemption used', 'Missing COI for two locations'] },
    context: 'Include lease abstracts with ASC 842 nuances and a couple of missing insurance certificates.',
  }),
  ehs: (rng) => ({
    anchors: { ehs: ['Two recordable incidents in the last year', 'Pending air permit renewal'] },
    context: 'Add EHS obligations, incidents, and pending permit renewals across sites.',
  }),
  debt: (rng) => ({
    anchors: { debt: ['DSCR covenant headroom < 10%', 'Recent waiver on leverage ratio'] },
    context: 'Include covenant headroom calculations and a waiver disclosure.',
  }),
  rpts: (rng) => ({
    anchors: { rpts: ['Founders Advisory Services Agreement', 'Lease to related entity at discount'] },
    context: 'Include related-party transactions that need governance review.',
  }),
};

function buildTasks({ scenarios, jurisdictions, currencies }) {
  const tasks = [];
  tasks.push('Compute top-10 customer concentration and flag if >40%.');
  tasks.push('Extract covenant types and current headroom from the debt summary.');
  tasks.push('List any related-party transactions with missing governance approvals.');
  tasks.push('Identify high-risk sanctions/PEP hits and summarize escalation notes.');
  tasks.push('Summarize export control classifications and any restricted destinations.');
  tasks.push('Reconcile revenue by customer with AR aging totals.');
  tasks.push('List DPIA entries at high risk and missing fields in ROPA.');
  tasks.push('Identify lease renewals due in the next 6 months and missing COIs.');
  tasks.push('Summarize significant litigation and potential exposure.');
  tasks.push('Extract SBOM components with critical vulns open >90 days.');
  return tasks;
}

export function buildScenario({ scenarios = [], severity = 'moderate', noise = 'low', jurisdictions, currencies, langs, seed }) {
  const rng = createRNG(seed ?? 12345);
  const norm = (scenarios.length ? scenarios : Object.keys(SCENARIO_TEMPLATES)).map(s => s.toLowerCase());
  const used = [];
  const anchors = {};
  const contexts = [];
  for (const key of norm) {
    const tmpl = SCENARIO_TEMPLATES[key];
    if (!tmpl) continue;
    const out = tmpl(rng);
    used.push(key);
    if (out.anchors) {
      for (const k of Object.keys(out.anchors)) {
        anchors[k] = (anchors[k] || []).concat(out.anchors[k]);
      }
    }
    if (out.context) contexts.push(out.context);
  }

  const S = {
    scenarios: used,
    severity,
    noise,
    jurisdictions: (jurisdictions && jurisdictions.length ? jurisdictions : DEFAULTS.jurisdictions),
    currencies: (currencies && currencies.length ? currencies : DEFAULTS.currencies),
    langs: (langs && langs.length ? langs : DEFAULTS.langs),
    seed: rng.seed,
    anchors,
    context: contexts.join('\n') || 'Include realistic red flags and edge cases where appropriate.',
  };
  S.tasks = buildTasks(S);
  return S;
}

