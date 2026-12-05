import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { runAudit, runRulesOnly, type AuditResult } from './audit.js';
import { loadItems } from './load.js';
import { renderReport } from './report.js';
import { scoreAgainstPlanted } from './score.js';
import {
  liveFullSolver, liveOptionsSolver, replayFullSolver, replayOptionsSolver, type Recordings,
} from './solvers.js';

const HELP = `blind-solver-eval: audit a multiple-choice test

Usage:
  blind-solver-eval <items.csv|items.json>            rules only: free, offline, no API key
  blind-solver-eval <items> --live                    full audit with two Claude models (needs ANTHROPIC_API_KEY)
  blind-solver-eval --demo                            replay the bundled Russian demo (recorded answers)
  blind-solver-eval --demo en                         replay the bundled English demo

Options:
  --recordings <file>   replay recorded solver answers for <items>
  --out <file>          where to write the Markdown report (default: reports/<mode>.md)

CSV columns: stem (or question), option columns (A,B,C,D or option1..), key (letter, 1-based number or option text), id (optional)
`;

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
function value(name: string): string | undefined {
  const i = argv.indexOf(`--${name}`);
  const v = i >= 0 ? argv[i + 1] : undefined;
  return v && !v.startsWith('--') ? v : undefined;
}

if (flag('help') || flag('h')) { console.log(HELP); process.exit(0); }

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const demoLang = flag('demo') ? (value('demo') ?? 'ru') : undefined;
const TAKES_VALUE = new Set(['--recordings', '--out', '--items', '--demo']);
const positional = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && TAKES_VALUE.has(argv[i - 1]!)));

let itemsPath: string;
let recordingsPath = value('recordings');
if (demoLang) {
  const suffix = demoLang === 'en' ? '-en' : '';
  itemsPath = join(pkgRoot, 'data', `items${suffix}.json`);
  recordingsPath = join(pkgRoot, 'data', `recordings${suffix}.json`);
} else if (value('items') ?? positional) {
  itemsPath = (value('items') ?? positional)!;
} else {
  console.log(HELP);
  process.exit(1);
}

const items = loadItems(itemsPath);
let result: AuditResult;
let mode: string;

if (flag('live')) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('Live mode needs ANTHROPIC_API_KEY (see .env.example). Without it, drop --live to run the free rule checks.');
    process.exit(2);
  }
  mode = 'live';
  // Two different models give more independent errors than one model asked twice.
  result = await runAudit(
    items,
    [liveFullSolver('opus', { model: 'claude-opus-5-5' }), liveFullSolver('sonnet', { model: 'claude-sonnet-5-5' })],
    [liveOptionsSolver('options-only', { model: 'claude-sonnet-5-5' })],
  );
} else if (recordingsPath) {
  mode = 'replay';
  const rec: Recordings = JSON.parse(readFileSync(recordingsPath, 'utf8'));
  result = await runAudit(
    items,
    rec.full.map((s) => replayFullSolver(s.name, s.answers)),
    rec.optionsOnly.map((s) => replayOptionsSolver(s.name, s.answers)),
  );
} else {
  mode = 'rules';
  result = runRulesOnly(items);
}

const seeded = items.some((it) => it.planted);
const title = { live: 'Audit report (live)', replay: 'Audit report (replay)', rules: 'Audit report (rules only)' }[mode];
const md = renderReport(result, seeded && mode !== 'rules' ? scoreAgainstPlanted(items, result) : undefined, title);

// Each demo language gets its own report file, so running one never overwrites the other.
const demoSuffix = demoLang === 'en' ? '-en' : '';
const out = value('out') ?? (mode === 'live' ? `reports/live-${Date.now()}.md` : `reports/${mode}${demoSuffix}.md`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, md + '\n');
console.log(md);
console.error(`\nwritten: ${out}`);
