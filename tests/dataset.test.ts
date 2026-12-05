import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runAudit } from '../src/audit.js';
import { scoreAgainstPlanted } from '../src/score.js';
import { replayFullSolver, replayOptionsSolver, type Recordings } from '../src/solvers.js';
import type { Item } from '../src/types.js';

/** Published scorecards. Changing a rule that moves these numbers must be deliberate. */
const SETS = [
  {
    name: 'Russian', items: 'data/items.json', recordings: 'data/recordings.json',
    expected: { 'wrong-key': [5, 6, ['q30']], 'two-correct': [4, 4, []], 'cue-leak': [6, 6, []] },
  },
  {
    name: 'English', items: 'data/items-en.json', recordings: 'data/recordings-en.json',
    expected: { 'wrong-key': [4, 4, []], 'two-correct': [4, 4, []], 'cue-leak': [4, 4, []] },
  },
];

describe.each(SETS)('$name seeded set', ({ items: itemsPath, recordings, expected }) => {
  const items: Item[] = JSON.parse(readFileSync(itemsPath, 'utf8'));
  const rec: Recordings = JSON.parse(readFileSync(recordings, 'utf8'));
  const full = () => rec.full.map((s) => replayFullSolver(s.name, s.answers));
  const opts = () => rec.optionsOnly.map((s) => replayOptionsSolver(s.name, s.answers));

  it('every item has 4 distinct options, a valid key and a unique id', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const it of items) {
      expect(it.options).toHaveLength(4);
      expect(new Set(it.options).size).toBe(4);
      expect(it.key).toBeGreaterThanOrEqual(0);
      expect(it.key).toBeLessThan(4);
    }
  });

  it('recordings cover every item for every solver', () => {
    for (const s of [...rec.full, ...rec.optionsOnly]) {
      expect(s.answers.map((a) => a.id).sort()).toEqual(items.map((i) => i.id).sort());
    }
  });

  it('reproduces the published scorecard with no false alarms', async () => {
    const score = scoreAgainstPlanted(items, await runAudit(items, full(), opts()));
    const byKind = Object.fromEntries(score.byKind.map((k) => [k.kind, [k.caught, k.planted, k.missed]]));
    expect(byKind).toEqual(expected);
    expect(score.falseAlarms).toEqual([]);
  });

  // Fool the tool first: break a clean item on purpose; the audit must turn red.
  it('catches a key we corrupt on purpose in every clean item', async () => {
    const misses: string[] = [];
    for (const target of items.filter((i) => !i.planted)) {
      const broken = items.map((i) => (i.id === target.id ? { ...i, key: (i.key + 1) % 4 } : i));
      const r = await runAudit(broken, full());
      if (!r.verdicts.find((v) => v.id === target.id)!.flags.includes('suspect-key')) misses.push(target.id);
    }
    expect(misses).toEqual([]);
  });
});
