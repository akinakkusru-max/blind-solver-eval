import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { runAudit } from './audit.js';
import { renderReport } from './report.js';
import { scoreAgainstPlanted } from './score.js';
import {
  liveFullSolver, liveOptionsSolver, replayFullSolver, replayOptionsSolver, type Recordings,
} from './solvers.js';
import type { Item } from './types.js';

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
}

const live = process.argv.includes('--live');
const itemsPath = arg('items', 'data/items.json');
const items: Item[] = JSON.parse(readFileSync(itemsPath, 'utf8'));

let result;
if (live) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('Live mode needs ANTHROPIC_API_KEY (see .env.example). Replay mode needs nothing.');
    process.exit(2);
  }
  // Two different models give more independent errors than one model asked twice.
  result = await runAudit(
    items,
    [liveFullSolver('opus', { model: 'claude-opus-5-5' }), liveFullSolver('sonnet', { model: 'claude-sonnet-5-5' })],
    [liveOptionsSolver('options-only', { model: 'claude-sonnet-5-5' })],
  );
} else {
  const rec: Recordings = JSON.parse(readFileSync(arg('recordings', 'data/recordings.json'), 'utf8'));
  result = await runAudit(
    items,
    rec.full.map((s) => replayFullSolver(s.name, s.answers)),
    rec.optionsOnly.map((s) => replayOptionsSolver(s.name, s.answers)),
  );
}

const seeded = items.some((it) => it.planted);
const md = renderReport(result, seeded ? scoreAgainstPlanted(items, result) : undefined,
  live ? 'Audit report (live)' : 'Audit report (replay)');

const out = arg('out', live ? `reports/live-${Date.now()}.md` : 'reports/replay.md');
mkdirSync('reports', { recursive: true });
writeFileSync(out, md + '\n');
console.log(md);
console.error(`\nwritten: ${out}`);
