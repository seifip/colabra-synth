// Taxonomy and manifest builder for the data room

import path from 'node:path';
import { pick as rngPick } from './random.mjs';

const SECTIONS = [
  '01 - Corporate',
  '02 - Financial',
  '03 - Legal',
  '04 - Tax',
  '05 - HR',
  '06 - IP',
  '07 - Product & Security',
  '08 - Compliance & Privacy',
  '09 - Operations',
  '10 - Commercial',
];

// RNG-aware helper
function pick(arr, rng) { return rngPick(arr, rng); }

// Weighted type distribution
const TYPE_WEIGHTS = [
  { kind: 'csv', ext: 'csv', weight: 0.4 },
  { kind: 'pdf', ext: 'pdf', weight: 0.35 },
  { kind: 'docx', ext: 'docx', weight: 0.25 },
];

function pickKind(rng) {
  const r = (rng?.random?.() ?? Math.random());
  let acc = 0;
  for (const t of TYPE_WEIGHTS) {
    acc += t.weight;
    if (r <= acc) return t;
  }
  return TYPE_WEIGHTS.at(-1);
}

// Templates
const TEMPLATES = {
  '01 - Corporate': {
    csv: [
      () => ({ title: 'Cap Table', name: 'Cap Table', prompt: (profile) => `Create a realistic capitalization table CSV for the company described below. Include columns: Shareholder, Security Type, Class, Shares, % Ownership (diluted), Liquidation Preference, Vesting, Notes. Use 20-60 rows. No markdown, output valid CSV only.\n\nCompany Profile:\n${profile}` }),
      () => ({ title: 'Subsidiaries', name: 'Subsidiaries List', prompt: (profile) => `Create a CSV list of subsidiaries with columns: Entity Name, Jurisdiction, Ownership %, Incorporation Date, Purpose, Status, Notes. Include 5-20 rows. Output CSV only.` }),
      () => ({ title: 'Licenses & Registrations', name: 'Licenses & Registrations Register', prompt: (profile) => `Create CSV: License/Registration, Jurisdiction, Number, Issued, Expires, Status, Renewal Steps, Subsidiary, Notes. Include 20-80 rows across multiple countries. Add 2-3 entries with 'Risk' in Notes for lapses. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Org Chart', name: 'Org Chart Overview', prompt: (profile) => `Write a 2-page text-only org chart overview describing key functions, leadership, and reporting lines. Use clear headings and bullet lists. No markdown.` }),
    ],
    docx: [
      () => ({ title: 'Board Minutes Summary', name: 'Board Minutes Summary', prompt: (profile) => `Draft a 2-3 page board meeting minutes summary referencing strategy, performance, financing, and key decisions relevant to M&A. Use headings, bullets, and short paragraphs. Plain text.` }),
      () => ({ title: 'Corporate Charter & Bylaws Summary', name: 'Corporate Charter & Bylaws Summary', prompt: (profile) => `Summarize the company charter/bylaws and any stockholders agreements, consent rights, protective provisions, and board composition mechanics. Include jurisdiction nuances for subsidiaries. 2-3 pages. Plain text.` })
    ]
  },
  '02 - Financial': {
    csv: [
      () => ({ title: 'Income Statements', name: 'Income Statements (Monthly 24m)', prompt: (profile) => `Generate a monthly income statement CSV for last 24 months. Columns: Month, Revenue, COGS, Gross Margin %, Opex (R&D, S&M, G&A), EBITDA, Net Income. Output CSV only.` }),
      () => ({ title: 'Balance Sheets', name: 'Balance Sheets (Quarterly 8q)', prompt: (profile) => `Generate a quarterly balance sheet CSV for last 8 quarters. Columns: Quarter, Cash, AR, Inventory, PP&E, Intangibles, AP, Debt, Equity. Output CSV only.` }),
      () => ({ title: 'Cash Flow', name: 'Cash Flow Statements (Monthly 24m)', prompt: (profile) => `Generate monthly cash flow statement CSV for last 24 months. Columns: Month, CFO, CFI, CFF, Net Change, Ending Cash. Output CSV only.` }),
      () => ({ title: 'AR Aging', name: 'AR Aging', prompt: (profile) => `Create AR aging CSV with columns: Customer, Current, 1-30, 31-60, 61-90, 90+, Total, Notes. 100-1000 rows. Output CSV only.` }),
      () => ({ title: 'AP Aging', name: 'AP Aging', prompt: (profile) => `Create AP aging CSV with columns: Vendor, Current, 1-30, 31-60, 61-90, 90+, Total, Notes. 100-1000 rows. Output CSV only.` }),
      () => ({ title: 'Revenue by Customer', name: 'Revenue by Customer', prompt: (profile) => `Generate a CSV of top 200 customers with columns: Customer, Industry, Country, Contract Type, Start Date, ACV, TCV, Renewal Date, Churn Risk %. Output CSV only.` }),
      () => ({ title: 'Budget vs Actual', name: 'Budget vs Actual (Monthly 24m)', prompt: (profile) => `Create CSV of budget vs actual for 24 months. Columns: Month, Metric, Budget, Actual, Variance, % Var. Include rows for Revenue, COGS, EBITDA, Cash Burn, Headcount. Output CSV only.` }),
      () => ({ title: 'Deferred Revenue Rollforward', name: 'Deferred Revenue Rollforward (Monthly 24m)', prompt: (profile) => `Create CSV: Month, Opening Deferred Rev, Billings, Revenue Recognized, FX Impact, Ending Deferred Rev. 24 rows. Include plausible seasonality. Output CSV only.` }),
      () => ({ title: 'Customer Concentration', name: 'Customer Concentration Analysis', prompt: (profile) => `Create CSV ranking top 50 customers by annual revenue: Rank, Customer, Revenue, % of Total, Region, Contract Type, Renewal Month, Flag (OK/Risk). Ensure top 10 >40% in aggregate. Output CSV only.` }),
      () => ({ title: 'Leases Schedule (ASC 842)', name: 'Leases Schedule (ASC 842)', prompt: (profile) => `Create CSV: Location, Lessor, Lease Type, Commencement, End, Base Rent, Escalation, ROU Asset, Lease Liability, Discount Rate, Notes. Include 20-60 rows; add 2 with 'Risk' in Notes for renewal/COI gaps. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Audit Report Summary', name: 'Audit Report Summary', prompt: (profile) => `Write a 2-3 page audit report summary describing scope, methodology, key findings, material weaknesses, and recommendations. Plain text, no markdown.` }),
      () => ({ title: 'KPI Dashboard', name: 'KPI Dashboard Narrative', prompt: (profile) => `Write a detailed narrative of monthly KPIs (growth, churn, ARPU, LTV/CAC, unit economics) and trends. 1-2 pages. Plain text.` }),
      () => ({ title: 'Debt & Covenants Summary', name: 'Debt Agreements & Covenant Compliance Summary', prompt: (profile) => `Summarize debt facilities, maturity, interest, covenants, and latest compliance certificate highlights. Note any waivers or near-breaches. 1-2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Financial Policies', name: 'Accounting Policies Memo', prompt: (profile) => `Draft a memo outlining key accounting policies and judgments relevant to M&A. Use headings and bullets. 2 pages. Plain text.` }),
      () => ({ title: 'Revenue Recognition Memo', name: 'Revenue Recognition Policy Memo', prompt: (profile) => `Draft a memo outlining revenue recognition policies (SaaS/subscription, services, hardware if any), performance obligations, variable consideration, and contract modifications. 2-3 pages. Plain text.` })
    ]
  },
  '03 - Legal': {
    csv: [
      () => ({ title: 'Contracts Index', name: 'Material Contracts Index', prompt: (profile) => `Create a CSV index of material contracts. Columns: Counterparty, Type, Effective Date, Term, Renewal, Termination, Jurisdiction, Governing Law, Assignment, Notes. 100-400 rows. Output CSV only.` }),
      () => ({ title: 'Related Party Transactions', name: 'Related Party Transactions Register', prompt: (profile) => `Create CSV: Counterparty, Relationship, Agreement Type, Start Date, Consideration, Governance Approval (Y/N), Notes, Flag. 20-80 rows with 2-3 'Risk' flags. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Customer MSA', name: `Sample Customer MSA`, prompt: (profile) => `Draft a realistic customer Master Services Agreement sample with sections, but concise (3-5 pages). Plain text.` }),
      () => ({ title: 'Supplier Agreement', name: `Sample Supplier Agreement`, prompt: (profile) => `Draft a realistic supplier agreement (2-4 pages). Plain text.` }),
      () => ({ title: 'Antitrust/Competition Assessment', name: 'Antitrust & Competition Compliance Assessment', prompt: (profile) => `Provide a high-level assessment of antitrust/competition compliance risks (pricing, market share, exclusivity, MFN), and merger control considerations in key jurisdictions. 1-2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Litigation Summary', name: 'Litigation Summary', prompt: (profile) => `Draft a litigation summary table of matters and a narrative overview (2 pages). Provide content as plain text.` }),
      () => ({ title: 'NDAs', name: 'Mutual NDA Template', prompt: (profile) => `Draft a concise mutual NDA template (2-3 pages). Plain text.` }),
      () => ({ title: 'Litigation Docket Summary', name: 'Litigation Docket Summary', prompt: (profile) => `Summarize all litigation/arbitration/regulatory matters: parties, forum, claims, status, potential exposure, insurance coverage. Use structured headings. 2-3 pages. Plain text.` })
    ]
  },
  '04 - Tax': {
    csv: [
      () => ({ title: 'Sales Tax Summary', name: 'Sales Tax Summary', prompt: (profile) => `Create a CSV of sales tax by state/country: Period, Jurisdiction, Nexus, Taxable Sales, Tax Due, Filings Status, Notes. Output CSV only.` }),
      () => ({ title: 'Tax Attributes', name: 'NOLs and Tax Credit Carryforwards', prompt: (profile) => `Create CSV: Jurisdiction, Attribute Type (NOL/R&D/Other), Amount, Year Originated, Expiry, Section Limitation (if any), Notes. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Tax Returns Summary', name: 'Tax Returns Summary', prompt: (profile) => `Summarize last 3 years company and subsidiaries tax returns, positions, and audits. 2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Transfer Pricing Policy', name: 'Transfer Pricing Policy', prompt: (profile) => `Draft a high-level transfer pricing policy overview relevant to the profile (1-2 pages). Plain text.` }),
      () => ({ title: 'Transfer Pricing Summary', name: 'Transfer Pricing Master/Local File Summary', prompt: (profile) => `Summarize transfer pricing framework, intercompany flows, key methods applied, tested party, and risk areas. 1-2 pages. Plain text.` })
    ]
  },
  '05 - HR': {
    csv: [
      () => ({ title: 'Employee Roster', name: 'Employee Roster', prompt: (profile) => `Create CSV: Employee ID, Name, Title, Dept, Location, Type (FTE/Contract), Start Date, Salary/Rate, Equity %, Manager, Status. 200-2000 rows. Output CSV only.` }),
      () => ({ title: 'Option Grants', name: 'Option Grants', prompt: (profile) => `Create CSV: Grant ID, Employee, Grant Date, Options, Exercise Price, Vesting Start, Vesting Schedule, Strike, Status. Output CSV only.` }),
      () => ({ title: 'Immigration & Work Authorization', name: 'Immigration & Work Authorization Status', prompt: (profile) => `Create CSV: Employee ID, Name, Country, Visa Type, Expiry, Employer of Record, Location, Manager, Notes, Flag (OK/Risk). Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Benefits Plan', name: 'Benefits Plan Overview', prompt: (profile) => `Write a benefits plan overview (medical, dental, retirement, leave). 1-2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Employee Handbook', name: 'Employee Handbook', prompt: (profile) => `Draft an employee handbook summary tailored to the profile (3-5 pages). Plain text.` }),
      () => ({ title: 'Background Check Policy', name: 'Background Check Policy', prompt: (profile) => `Draft a concise background checks policy including scope, timing, adjudication, and privacy considerations. 1-2 pages. Plain text.` })
    ]
  },
  '06 - IP': {
    csv: [
      () => ({ title: 'Patent List', name: 'Patent List', prompt: (profile) => `Create CSV: Patent/Application No., Title, Filing Date, Jurisdiction, Status, Assignee, Maintenance Due, Notes. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'IP Strategy', name: 'IP Strategy Memo', prompt: (profile) => `Write an IP strategy memo emphasizing portfolio, competitive moat, and risks. 2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Trademark Register', name: 'Trademark Register Summary', prompt: (profile) => `Summarize trademarks and classes, conflicts, and usage. 1-2 pages. Plain text.` }),
      () => ({ title: 'IP Litigation & Claims', name: 'IP Litigation & Claims Summary', prompt: (profile) => `Summarize any IP disputes, infringement claims, FTO analysis, licensing disputes, and defensive publications. 1-2 pages. Plain text.` })
    ]
  },
  '07 - Product & Security': {
    csv: [
      () => ({ title: 'Incidents Log', name: 'Security Incidents Log', prompt: (profile) => `Create CSV: Date, Severity, Summary, Affected Systems, Root Cause, Time to Detect, Time to Resolve, Corrective Actions. 50-200 rows. Output CSV only.` }),
      () => ({ title: 'Vulnerability Scan Results', name: 'Vulnerability Scan Results', prompt: (profile) => `Create CSV: Date, Asset, Severity, CVE, Description, Owner, Status, Days Open, Notes. 200-1000 rows. Include a few critical items marked 'Risk'. Output CSV only.` }),
      () => ({ title: 'Open Source Inventory', name: 'Open Source SBOM Inventory', prompt: (profile) => `Create CSV: Component, Version, License, Usage, Repo, Vulnerabilities, Owner, Notes, Flag. 500-2000 rows. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Architecture Overview', name: 'Architecture Overview', prompt: (profile) => `Write a system architecture overview including components, data flows, scaling, and dependencies. 2 pages. Plain text.` }),
      () => ({ title: 'Security Policies', name: 'Security Policies', prompt: (profile) => `Write a summary of security policies (access, change, DR, backup, logging). 2 pages. Plain text.` }),
      () => ({ title: 'Penetration Test Summary', name: 'Penetration Test Executive Summary', prompt: (profile) => `Summarize latest penetration test scope, methodology, key findings, and remediation status. 1-2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Incident Postmortem', name: 'Incident Postmortem Template', prompt: (profile) => `Draft a postmortem template and example for a significant incident aligned with the profile. 2-3 pages. Plain text.` })
    ]
  },
  '08 - Compliance & Privacy': {
    csv: [
      () => ({ title: 'Compliance Matrix', name: 'Compliance Obligations Matrix', prompt: (profile) => `Create CSV: Framework, Control, Owner, Evidence, Frequency, Status, Last Tested, Notes. Output CSV only.` }),
      () => ({ title: 'Sanctions & PEP Screening', name: 'Sanctions & PEP Screening Results', prompt: (profile) => `Create CSV of synthetic screening results for customers and vendors: Entity, Type (Customer/Vendor), Jurisdiction, List (OFAC/EU/UK/UN/PEP), Match Score %, Status (Cleared/Review/Escalated), Analyst Notes, Flag. Include 2-5 escalations. Output CSV only.` }),
      () => ({ title: 'Export Controls', name: 'Export Control Classification Matrix', prompt: (profile) => `Create CSV: Product/Feature, ECCN, Jurisdiction, License Exception, Destination Restrictions, Entity List Sensitivity, Notes. Output CSV only.` }),
      () => ({ title: 'ROPA', name: 'Records of Processing Activities (ROPA)', prompt: (profile) => `Create CSV: Activity, Purpose, Data Categories, Data Subjects, Systems, Recipients, Retention, Legal Basis, DPA in Place (Y/N), Transfers Outside EEA (Y/N), Notes. Output CSV only.` }),
      () => ({ title: 'DPIA Register', name: 'DPIA Register', prompt: (profile) => `Create CSV: DPIA ID, Process Name, Date, Risk Level, Mitigations, DPO Approval, Review Date, Notes. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'SOC2 Summary', name: 'SOC2 Report Summary', prompt: (profile) => `Write a SOC2 Type II summary highlighting scope, exceptions, and remediation. 2 pages. Plain text.` }),
      () => ({ title: 'Privacy Program', name: 'Privacy Program Overview', prompt: (profile) => `Write a privacy program overview (data inventory, DPIA, DSR, vendors). 2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'GDPR Readiness', name: 'GDPR Readiness Memo', prompt: (profile) => `Draft a GDPR readiness memo with gaps and mitigation. 2 pages. Plain text.` }),
      () => ({ title: 'AML/KYC Program Overview', name: 'AML KYC Program Overview', prompt: (profile) => `Draft a concise AML/KYC program overview covering risk assessment, screening cadence, onboarding, ongoing monitoring, and escalation. 1-2 pages. Plain text.` })
    ]
  },
  '09 - Operations': {
    csv: [
      () => ({ title: 'Vendors', name: 'Vendors List', prompt: (profile) => `Create CSV: Vendor, Category, Contract Type, Start Date, End Date, Annual Spend, Risk, Owner, Notes. 200-1000 rows. Output CSV only.` }),
      () => ({ title: 'Inventory', name: 'Inventory', prompt: (profile) => `Create CSV: SKU, Description, Category, Location, On Hand, On Order, Unit Cost, Value, Turns, Notes. Output CSV only.` }),
      () => ({ title: 'Insurance Policies', name: 'Insurance Policies Schedule', prompt: (profile) => `Create CSV: Line (GL/D&O/Cyber/etc.), Carrier, Policy No., Limits, Deductible, Period, Broker, Named Insureds, Notes, Flag. 10-30 rows. Output CSV only.` }),
      () => ({ title: 'Real Estate & Leases', name: 'Real Estate & Lease Abstracts', prompt: (profile) => `Create CSV: Site, Address, Country, Lessor, Type, Lease Start, Lease End, Area (sq ft), Permits Required, Sublease (Y/N), Notes, Flag. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'SOPs', name: 'Standard Operating Procedures', prompt: (profile) => `Write an SOPs booklet overview for 5-10 key processes. 2-3 pages. Plain text.` }),
      () => ({ title: 'EHS Compliance Summary', name: 'Environmental Health & Safety Compliance Summary', prompt: (profile) => `Summarize EHS obligations, permits, inspections, incidents, and remediation programs across jurisdictions. 1-2 pages. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Facilities Overview', name: 'Facilities Overview', prompt: (profile) => `Write facilities overview (locations, leases, capacity, constraints). 1-2 pages. Plain text.` })
    ]
  },
  '10 - Commercial': {
    csv: [
      () => ({ title: 'Pipeline', name: 'Sales Pipeline', prompt: (profile) => `Create CSV: Opportunity, Stage, Owner, Region, ACV, Probability %, Forecast Quarter, Close Date, Notes. 300-2000 rows. Output CSV only.` }),
      () => ({ title: 'Top Customers', name: 'Top Customers', prompt: (profile) => `Create CSV of top 200 customers: Customer, Vertical, HQ, ACV, Tenure (months), NPS, Renewal Risk, Expansion Potential. Output CSV only.` }),
      () => ({ title: 'Pricing & Discount Policy', name: 'Price List & Discount Policy', prompt: (profile) => `Create CSV: Product, SKU, List Price, Currency, Standard Discount %, Floor %, Approval Required (Y/N), Notes. Include multiple currencies and regions. Output CSV only.` })
    ],
    pdf: [
      () => ({ title: 'Customer Profiles', name: 'Customer Profiles Pack', prompt: (profile) => `Write a collection of 8-12 one-paragraph customer profiles with key outcomes and metrics. Plain text.` })
    ],
    docx: [
      () => ({ title: 'Go-To-Market Plan', name: 'Go-To-Market Plan', prompt: (profile) => `Write a GTM plan summary (ICP, segments, channels, pricing, enablement). 2-3 pages. Plain text.` }),
      () => ({ title: 'Anti-Bribery & Corruption', name: 'Anti-Bribery & Corruption Policy', prompt: (profile) => `Draft a concise ABC policy with gifts/hospitality register expectations, third-party due diligence, and training. 1-2 pages. Plain text.` })
    ]
  },
};

function nextSpec(section, rng) {
  const kinds = ['csv', 'pdf', 'docx'];
  const choice = pickKind(rng);
  const bank = TEMPLATES[section]?.[choice.kind];
  const fallbackBank = TEMPLATES[section]?.[pick(kinds, rng)];
  const factory = (bank && bank.length ? pick(bank, rng) : pick(fallbackBank, rng));
  const { title, name, prompt } = factory();
  return {
    section,
    title,
    fileName: name,
    prompt,
    kind: choice.kind,
    ext: choice.ext,
    temperature: 0.6,
    maxTokens: choice.kind === 'csv' ? 2000 : 2500,
  };
}

// Must-have documents for comprehensive coverage across risk areas
const MUST_HAVE = [
  // Corporate
  { section: '01 - Corporate', kind: 'docx', ext: 'docx', title: 'Corporate Charter & Bylaws Summary', name: 'Corporate Charter & Bylaws Summary', prompt: (p) => `Summarize the company charter/bylaws and any stockholders agreements, consent rights, protective provisions, and board composition mechanics. Include jurisdiction nuances for subsidiaries. 2-3 pages. Plain text.` },
  { section: '01 - Corporate', kind: 'csv', ext: 'csv', title: 'Licenses & Registrations', name: 'Licenses & Registrations Register', prompt: (p) => `Create CSV: License/Registration, Jurisdiction, Number, Issued, Expires, Status, Renewal Steps, Subsidiary, Notes. Include 20-80 rows across multiple countries. Add 2-3 entries with 'Risk' in Notes for lapses. Output CSV only.` },
  // Financial
  { section: '02 - Financial', kind: 'csv', ext: 'csv', title: 'Deferred Revenue Rollforward', name: 'Deferred Revenue Rollforward (Monthly 24m)', prompt: (p) => `Create CSV: Month, Opening Deferred Rev, Billings, Revenue Recognized, FX Impact, Ending Deferred Rev. 24 rows. Include plausible seasonality. Output CSV only.` },
  { section: '02 - Financial', kind: 'csv', ext: 'csv', title: 'Customer Concentration', name: 'Customer Concentration Analysis', prompt: (p) => `Create CSV ranking top 50 customers by annual revenue: Rank, Customer, Revenue, % of Total, Region, Contract Type, Renewal Month, Flag (OK/Risk). Ensure top 10 >40% in aggregate. Output CSV only.` },
  { section: '02 - Financial', kind: 'csv', ext: 'csv', title: 'Leases Schedule (ASC 842)', name: 'Leases Schedule (ASC 842)', prompt: (p) => `Create CSV: Location, Lessor, Lease Type, Commencement, End, Base Rent, Escalation, ROU Asset, Lease Liability, Discount Rate, Notes. Include 20-60 rows; add 2 with 'Risk' in Notes for renewal/COI gaps. Output CSV only.` },
  { section: '02 - Financial', kind: 'pdf', ext: 'pdf', title: 'Debt & Covenants Summary', name: 'Debt Agreements & Covenant Compliance Summary', prompt: (p) => `Summarize debt facilities, maturity, interest, covenants, and latest compliance certificate highlights. Note any waivers or near-breaches. 1-2 pages. Plain text.` },
  // Legal
  { section: '03 - Legal', kind: 'csv', ext: 'csv', title: 'Related Party Transactions', name: 'Related Party Transactions Register', prompt: (p) => `Create CSV: Counterparty, Relationship, Agreement Type, Start Date, Consideration, Governance Approval (Y/N), Notes, Flag. 20-80 rows with 2-3 'Risk' flags. Output CSV only.` },
  { section: '03 - Legal', kind: 'docx', ext: 'docx', title: 'Litigation Docket Summary', name: 'Litigation Docket Summary', prompt: (p) => `Summarize all litigation/arbitration/regulatory matters: parties, forum, claims, status, potential exposure, insurance coverage. Use structured headings. 2-3 pages. Plain text.` },
  { section: '03 - Legal', kind: 'pdf', ext: 'pdf', title: 'Antitrust/Competition Assessment', name: 'Antitrust & Competition Compliance Assessment', prompt: (p) => `Provide a high-level assessment of antitrust/competition compliance risks (pricing, market share, exclusivity, MFN), and merger control considerations in key jurisdictions. 1-2 pages. Plain text.` },
  // Tax
  { section: '04 - Tax', kind: 'csv', ext: 'csv', title: 'Tax Attributes', name: 'NOLs and Tax Credit Carryforwards', prompt: (p) => `Create CSV: Jurisdiction, Attribute Type (NOL/R&D/Other), Amount, Year Originated, Expiry, Section Limitation (if any), Notes. Output CSV only.` },
  { section: '04 - Tax', kind: 'docx', ext: 'docx', title: 'Transfer Pricing Summary', name: 'Transfer Pricing Master/Local File Summary', prompt: (p) => `Summarize transfer pricing framework, intercompany flows, key methods applied, tested party, and risk areas. 1-2 pages. Plain text.` },
  // HR
  { section: '05 - HR', kind: 'csv', ext: 'csv', title: 'Immigration & Work Authorization', name: 'Immigration & Work Authorization Status', prompt: (p) => `Create CSV: Employee ID, Name, Country, Visa Type, Expiry, Employer of Record, Location, Manager, Notes, Flag (OK/Risk). Output CSV only.` },
  // IP & Security
  { section: '06 - IP', kind: 'docx', ext: 'docx', title: 'IP Litigation & Claims', name: 'IP Litigation & Claims Summary', prompt: (p) => `Summarize any IP disputes, infringement claims, FTO analysis, licensing disputes, and defensive publications. 1-2 pages. Plain text.` },
  { section: '07 - Product & Security', kind: 'csv', ext: 'csv', title: 'Vulnerability Scan Results', name: 'Vulnerability Scan Results', prompt: (p) => `Create CSV: Date, Asset, Severity, CVE, Description, Owner, Status, Days Open, Notes. 200-1000 rows. Include a few critical items marked 'Risk'. Output CSV only.` },
  { section: '07 - Product & Security', kind: 'pdf', ext: 'pdf', title: 'Penetration Test Summary', name: 'Penetration Test Executive Summary', prompt: (p) => `Summarize latest penetration test scope, methodology, key findings, and remediation status. 1-2 pages. Plain text.` },
  { section: '07 - Product & Security', kind: 'csv', ext: 'csv', title: 'Open Source Inventory', name: 'Open Source SBOM Inventory', prompt: (p) => `Create CSV: Component, Version, License, Usage, Repo, Vulnerabilities, Owner, Notes, Flag. 500-2000 rows. Output CSV only.` },
  // Compliance & Privacy
  { section: '08 - Compliance & Privacy', kind: 'csv', ext: 'csv', title: 'Sanctions & PEP Screening', name: 'Sanctions & PEP Screening Results', prompt: (p) => `Create CSV of synthetic screening results for customers and vendors: Entity, Type (Customer/Vendor), Jurisdiction, List (OFAC/EU/UK/UN/PEP), Match Score %, Status (Cleared/Review/Escalated), Analyst Notes, Flag. Include 2-5 escalations. Output CSV only.` },
  { section: '08 - Compliance & Privacy', kind: 'docx', ext: 'docx', title: 'AML/KYC Program Overview', name: 'AML KYC Program Overview', prompt: (p) => `Draft a concise AML/KYC program overview covering risk assessment, screening cadence, onboarding, ongoing monitoring, and escalation. 1-2 pages. Plain text.` },
  { section: '08 - Compliance & Privacy', kind: 'csv', ext: 'csv', title: 'Export Controls', name: 'Export Control Classification Matrix', prompt: (p) => `Create CSV: Product/Feature, ECCN, Jurisdiction, License Exception, Destination Restrictions, Entity List Sensitivity, Notes. Output CSV only.` },
  { section: '08 - Compliance & Privacy', kind: 'csv', ext: 'csv', title: 'ROPA', name: 'Records of Processing Activities (ROPA)', prompt: (p) => `Create CSV: Activity, Purpose, Data Categories, Data Subjects, Systems, Recipients, Retention, Legal Basis, DPA in Place (Y/N), Transfers Outside EEA (Y/N), Notes. Output CSV only.` },
  { section: '08 - Compliance & Privacy', kind: 'csv', ext: 'csv', title: 'DPIA Register', name: 'DPIA Register', prompt: (p) => `Create CSV: DPIA ID, Process Name, Date, Risk Level, Mitigations, DPO Approval, Review Date, Notes. Output CSV only.` },
  // Operations
  { section: '09 - Operations', kind: 'csv', ext: 'csv', title: 'Insurance Policies', name: 'Insurance Policies Schedule', prompt: (p) => `Create CSV: Line (GL/D&O/Cyber/etc.), Carrier, Policy No., Limits, Deductible, Period, Broker, Named Insureds, Notes, Flag. 10-30 rows. Output CSV only.` },
  { section: '09 - Operations', kind: 'csv', ext: 'csv', title: 'Real Estate & Leases', name: 'Real Estate & Lease Abstracts', prompt: (p) => `Create CSV: Site, Address, Country, Lessor, Type, Lease Start, Lease End, Area (sq ft), Permits Required, Sublease (Y/N), Notes, Flag. Output CSV only.` },
  { section: '09 - Operations', kind: 'pdf', ext: 'pdf', title: 'EHS Compliance Summary', name: 'Environmental Health & Safety Compliance Summary', prompt: (p) => `Summarize EHS obligations, permits, inspections, incidents, and remediation programs across jurisdictions. 1-2 pages. Plain text.` },
  // Commercial
  { section: '10 - Commercial', kind: 'csv', ext: 'csv', title: 'Pricing & Discount Policy', name: 'Price List & Discount Policy', prompt: (p) => `Create CSV: Product, SKU, List Price, Currency, Standard Discount %, Floor %, Approval Required (Y/N), Notes. Include multiple currencies and regions. Output CSV only.` },
  { section: '10 - Commercial', kind: 'docx', ext: 'docx', title: 'Anti-Bribery & Corruption', name: 'Anti-Bribery & Corruption Policy', prompt: (p) => `Draft a concise ABC policy with gifts/hospitality register expectations, third-party due diligence, and training. 1-2 pages. Plain text.` },
];

export function buildManifest({ count, description, profile, preset = 'comprehensive', rng, scenario }) {
  const items = [];
  const sections = new Set(SECTIONS);

  if (preset === 'comprehensive') {
    // Add must-have documents first; ensure fileName exists
    for (const m of MUST_HAVE) {
      items.push({ ...m, fileName: m.name });
    }
  }
  // Always ensure at least one doc per section
  for (const s of SECTIONS) {
    if (!items.some(it => it.section === s)) {
      items.push(nextSpec(s, rng));
    }
  }

  // Fill remaining
  while (items.length < count) {
    const s = pick(SECTIONS, rng);
    const spec = nextSpec(s, rng);

    // Add variation to file names
    const stamp = Math.floor(((rng?.random?.() ?? Math.random())) * 10_000).toString().padStart(4, '0');
    spec.fileName = `${spec.fileName} - ${stamp}`;
    items.push(spec);
  }

  // Add some scenario-derived variety into names using description keywords
  if (description) {
    const tags = description.split(/[,\s]+/).filter(Boolean).slice(0, 3).map(t => t.replace(/[^a-z0-9-]/gi, ''));
    items.forEach((it, i) => {
      if (i % 7 === 0 && tags.length) {
        it.fileName = `${it.fileName} [${tags.join('-').toLowerCase()}]`;
      }
    });
  }

  // Assign languages if provided
  const langs = (scenario?.langs || ['en']).filter(Boolean);
  if (langs.length > 1) {
    items.forEach((it, i) => {
      if (i % 11 === 0) {
        const pool = langs.filter(l => l !== 'en');
        const chosen = (pool.length ? pick(pool, rng) : pick(langs, rng));
        it.lang = chosen;
      }
    });
  }

  return { items, sections };
}
