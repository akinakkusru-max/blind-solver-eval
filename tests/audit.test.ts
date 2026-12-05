import { describe, expect, it } from 'vitest';
import { cueSignals, runAudit } from '../src/audit.js';
import { toFullView, toOptionsView } from '../src/solvers.js';
import type { FullAnswer, FullSolver, Item } from '../src/types.js';

/** A fake solver that answers from a fixed table: id -> [choice, ...acceptable]. */
function fake(name: string, table: Record<string, number[]>): FullSolver {
  return {
    name,
    async solve(v): Promise<FullAnswer> {
      const [choice, ...rest] = table[v.id]!;
      const acceptable = [choice!, ...rest];
      return { id: v.id, choice: choice!, acceptable, multipleCorrect: acceptable.length > 1 };
    },
  };
}

const items: Item[] = [
  { id: 'ok', stem: 'Я ___ в Москве.', options: ['живу', 'живёт', 'живёшь', 'живут'], key: 0 },
  { id: 'badkey', stem: 'Я ___ по-русски.', options: ['говорю', 'говорит', 'говорят', 'говоришь'], key: 1 },
  { id: 'two', stem: 'Мы ___ в парке.', options: ['гуляем', 'отдыхаем', 'гуляет', 'отдыхают'], key: 0 },
  { id: 'split', stem: 'Это ___ мамы.', options: ['для', 'от', 'к', 'о'], key: 0 },
];

describe('runAudit', () => {
  const a = fake('a', { ok: [0], badkey: [0], two: [0, 1], split: [0] });
  const b = fake('b', { ok: [0], badkey: [0], two: [0], split: [1] });

  it('flags the right thing on each item and nothing on the clean one', async () => {
    const r = await runAudit(items, [a, b]);
    const flags = Object.fromEntries(r.verdicts.map((v) => [v.id, v.flags]));
    expect(flags.ok).toEqual([]);
    expect(flags.badkey).toEqual(['suspect-key']);
    expect(flags.two).toEqual(['ambiguous']);
    expect(flags.split).toEqual(['solver-split']);
  });

  it('refuses to run with a single solver (one opinion is not a check)', async () => {
    await expect(runAudit(items, [a])).rejects.toThrow(/two/);
  });

  it('known limit: solvers that share the key\'s error leave a wrong key unflagged', async () => {
    const wrongButAgreed = fake('c', { ok: [0], badkey: [1], two: [0], split: [0] });
    const alsoWrong = fake('d', { ok: [0], badkey: [1], two: [0], split: [0] });
    const r = await runAudit(items, [wrongButAgreed, alsoWrong]);
    expect(r.verdicts.find((v) => v.id === 'badkey')!.flags).toEqual([]);
  });
});

describe('cueSignals', () => {
  it('flags a key that is far longer, echoes the stem and has many more words', () => {
    const leak: Item = { id: 'l', stem: 'Где находится библиотека?', options: ['Я.', 'Библиотека находится на улице Пушкина.', 'Да.', 'Там.'], key: 1 };
    expect(cueSignals(leak)).toHaveLength(3);
  });

  it('word-count rule catches a many-word key that is not much longer in letters', () => {
    // 'я и ты и он' is 11 letters vs 'спасибо' 7 (only 1.6x, under the length rule),
    // but 5 words vs 1: still a give-away.
    const leak: Item = { id: 'w', stem: 'Кто придёт?', options: ['спасибо', 'я и ты и он', 'завтра', 'синий'], key: 1 };
    const cues = cueSignals(leak);
    expect(cues).toHaveLength(1);
    expect(cues[0]).toMatch(/5 words/);
  });

  it('stays quiet on balanced inflection options', () => {
    expect(cueSignals(items[0]!)).toEqual([]);
  });
});

describe('views', () => {
  it('never pass the key or planted info to a solver', () => {
    const it0: Item = { ...items[1]!, planted: { kind: 'wrong-key', trueKey: 0 } };
    expect(Object.keys(toFullView(it0)).sort()).toEqual(['id', 'options', 'stem']);
    expect(Object.keys(toOptionsView(it0)).sort()).toEqual(['id', 'options']);
  });
});
