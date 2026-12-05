import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runAudit } from '../src/audit.js';
import { scoreAgainstPlanted } from '../src/score.js';
import { replayFullSolver, replayOptionsSolver, type Recordings } from '../src/solvers.js';
import type { Item } from '../src/types.js';

const items: Item[] = JSON.parse(readFileSync('data/items.json', 'utf8'));
const rec: Recordings = JSON.parse(readFileSync('data/recordings.json', 'utf8'));
const full = () => rec.full.map((s) => replayFullSolver(s.name, s.answers));
const opts = () => rec.optionsOnly.map((s) => replayOptionsSolver(s.name, s.answers));

describe('dataset integrity', () => {
  it('every item has 4 options, a valid key and a unique id', () => {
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
});

describe('replay audit on the seeded set', () => {
  it('reproduces the published scorecard', async () => {
    const score = scoreAgainstPlanted(items, await runAudit(items, full(), opts()));
    const byKind = Object.fromEntries(score.byKind.map((k) => [k.kind, [k.caught, k.planted, k.missed]]));
    expect(byKind['wrong-key']).toEqual([5, 6, ['q30']]);
    expect(byKind['two-correct']).toEqual([4, 4, []]);
    expect(byKind['cue-leak']).toEqual([6, 6, []]);
    expect(score.falseAlarms).toEqual([]);
  });

  // Fool the tool first: break a clean item on purpose; the audit must turn red.
  it('catches a key we corrupt on purpose in every clean item', async () => {
    const clean = items.filter((i) => !i.planted);
    const misses: string[] = [];
    for (const target of clean) {
      const broken = items.map((i) => (i.id === target.id ? { ...i, key: (i.key + 1) % 4 } : i));
      const r = await runAudit(broken, full());
      if (!r.verdicts.find((v) => v.id === target.id)!.flags.includes('suspect-key')) misses.push(target.id);
    }
    expect(misses).toEqual([]);
  });
});
