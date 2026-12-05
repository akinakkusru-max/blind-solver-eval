/** Chance accuracy for items with the given option counts (mean of 1/n). */
export function chanceRate(optionCounts: number[]): number {
  if (optionCounts.length === 0) return 0;
  return optionCounts.reduce((s, n) => s + 1 / n, 0) / optionCounts.length;
}

/** Natural log of n choose k, stable for the sizes used here. */
function logChoose(n: number, k: number): number {
  let s = 0;
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i);
  return s;
}

/**
 * One-sided exact binomial test: P(X >= hits) when each trial succeeds with
 * probability p. A small value means the strategy beats chance by more than luck.
 */
export function binomialTail(hits: number, trials: number, p: number): number {
  if (hits <= 0) return 1;
  if (p <= 0) return hits > 0 ? 0 : 1;
  if (p >= 1) return 1;
  let total = 0;
  for (let k = hits; k <= trials; k++) {
    total += Math.exp(logChoose(trials, k) + k * Math.log(p) + (trials - k) * Math.log(1 - p));
  }
  return Math.min(1, total);
}

export interface StrategyResult {
  name: string;
  hits: number;
  trials: number;
  rate: number;
  chance: number;
  pValue: number;
  /** True when the rate exceeds chance + tolerance AND the excess is unlikely to be luck. */
  leaks: boolean;
}

/** Default rule: a bot "leaks" if it beats chance by more than 10 points and p < 0.05. */
export const TOLERANCE = 0.1;
export const ALPHA = 0.05;

export function judge(name: string, hits: number, trials: number, chance: number): StrategyResult {
  const rate = trials === 0 ? 0 : hits / trials;
  const pValue = binomialTail(hits, trials, chance);
  return { name, hits, trials, rate, chance, pValue, leaks: rate > chance + TOLERANCE && pValue < ALPHA };
}
