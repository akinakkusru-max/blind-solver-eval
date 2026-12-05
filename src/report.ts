import type { AuditResult } from './audit.js';
import type { Scorecard } from './score.js';
import type { StrategyResult } from './stats.js';

const pct = (x: number) => `${(x * 100).toFixed(0)}%`;

function strategyTable(rows: StrategyResult[]): string {
  const lines = ['| Strategy | Hits | Rate | Chance | p (one-sided) | Leak? |', '|---|---|---|---|---|---|'];
  for (const r of rows) {
    lines.push(`| ${r.name} | ${r.hits}/${r.trials} | ${pct(r.rate)} | ${pct(r.chance)} | ${r.pValue.toFixed(3)} | ${r.leaks ? '**yes**' : 'no'} |`);
  }
  return lines.join('\n');
}

export function renderReport(result: AuditResult, score?: Scorecard, title = 'Audit report'): string {
  const out: string[] = [`# ${title}`, ''];

  out.push('## Flagged items', '');
  const flagged = result.verdicts.filter((v) => v.flags.length > 0);
  if (flagged.length === 0) out.push('No item was flagged.');
  else {
    out.push('| Item | Flags | Why |', '|---|---|---|');
    for (const v of flagged) out.push(`| ${v.id} | ${v.flags.join(', ')} | ${v.reasons.join('; ')} |`);
  }
  out.push('', `${flagged.length} of ${result.verdicts.length} items flagged.`, '');

  if (result.solverAgreement.length > 0) {
    out.push('## Solver agreement with the published key', '');
    for (const s of result.solverAgreement) out.push(`- ${s.name}: ${s.agree}/${s.total}`);
    out.push('');
  } else {
    out.push(
      '> Rules-only mode: no LLM solvers ran, so wrong keys and ambiguous items were **not** checked.',
      '> Only give-away options (cue leaks) are reported. Run with `--live` for the full audit.', '',
    );
  }

  out.push('## Rule-based surface bots (no language knowledge)', '', strategyTable(result.surface), '');
  if (result.optionsOnly.length > 0) {
    out.push(
      '## Options-only LLM (stem hidden)', '', strategyTable(result.optionsOnly), '',
      '> A model that knows the language can often pick the right inflected form without the stem.',
      '> Read this row as "how much the options alone give away to a fluent reader", not as a defect count.', '',
    );
  }

  if (score) {
    out.push('## Score against planted flaws', '', '| Planted flaw | Caught | Missed |', '|---|---|---|');
    for (const k of score.byKind) out.push(`| ${k.kind} | ${k.caught}/${k.planted} | ${k.missed.join(', ') || '-'} |`);
    out.push('', `False alarms on clean items: ${score.falseAlarms.length}/${score.cleanTotal}${score.falseAlarms.length ? ` (${score.falseAlarms.join(', ')})` : ''}`, '');
  }
  return out.join('\n');
}
