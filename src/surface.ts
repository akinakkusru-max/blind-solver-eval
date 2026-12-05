import type { Item } from './types.js';

/**
 * Rule-based "surface" bots. None of them knows the target language.
 * Each returns the indices it would pick (ties = several indices). A bot that
 * beats chance by a wide margin means the test can be passed without the skill
 * it claims to measure.
 */
export interface SurfaceBot {
  name: string;
  pick(item: Item): number[];
}

function argBest(values: number[], better: (a: number, b: number) => boolean): number[] {
  let best: number[] = [];
  values.forEach((v, i) => {
    if (best.length === 0) best = [i];
    else {
      const ref = values[best[0]!]!;
      if (better(v, ref)) best = [i];
      else if (v === ref) best.push(i);
    }
  });
  return best;
}

const length = (s: string) => [...s].length;

/** Lower-case word stems (first 4 letters) so inflected forms still match. */
function stems(s: string): Set<string> {
  const words = s.toLowerCase().match(/\p{L}+/gu) ?? [];
  return new Set(words.filter((w) => w.length >= 3).map((w) => w.slice(0, 4)));
}

export const surfaceBots: SurfaceBot[] = [
  {
    name: 'longest-option',
    pick: (it) => argBest(it.options.map(length), (a, b) => a > b),
  },
  {
    name: 'shortest-option',
    pick: (it) => argBest(it.options.map(length), (a, b) => a < b),
  },
  {
    name: 'length-outlier',
    pick: (it) => {
      const lens = it.options.map(length);
      const mean = lens.reduce((s, n) => s + n, 0) / lens.length;
      return argBest(lens.map((n) => Math.abs(n - mean)), (a, b) => a > b);
    },
  },
  {
    name: 'stem-overlap',
    pick: (it) => {
      const stemWords = stems(it.stem);
      const overlap = it.options.map((o) => [...stems(o)].filter((w) => stemWords.has(w)).length);
      if (Math.max(...overlap) === 0) return it.options.map((_, i) => i);
      return argBest(overlap, (a, b) => a > b);
    },
  },
];

/**
 * Expected hits for a bot that picks uniformly among its tied candidates:
 * credit 1/k when the key is one of k ties.
 */
export function expectedHit(picks: number[], key: number): number {
  return picks.includes(key) ? 1 / picks.length : 0;
}

/** True when the bot points at the key alone (no tie). Used for per-item flags. */
export function uniqueHit(picks: number[], key: number): boolean {
  return picks.length === 1 && picks[0] === key;
}
