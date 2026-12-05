import { chanceRate, judge, type StrategyResult } from './stats.js';
import { expectedHit, surfaceBots, uniqueHit } from './surface.js';
import { toFullView, toOptionsView } from './solvers.js';
import type { Flag, FullAnswer, FullSolver, Item, ItemVerdict, OptionsSolver } from './types.js';

export interface AuditResult {
  verdicts: ItemVerdict[];
  surface: StrategyResult[];
  optionsOnly: StrategyResult[];
  /** Each full solver's agreement with the published key. */
  solverAgreement: { name: string; agree: number; total: number }[];
}

function surfaceTable(items: Item[]): StrategyResult[] {
  const chance = chanceRate(items.map((it) => it.options.length));
  return surfaceBots.map((b) => {
    const hits = items.reduce((s, it) => s + expectedHit(b.pick(it), it.key), 0);
    return judge(b.name, Math.round(hits), items.length, chance);
  });
}

/**
 * No-key mode: only the rule-based checks. Free and offline, so anyone can run
 * it on their own test. It cannot find wrong keys or ambiguous items.
 */
export function runRulesOnly(items: Item[]): AuditResult {
  const verdicts = items.map((it) => {
    const cues = cueSignals(it);
    return { id: it.id, flags: cues.length ? (['cue-leak'] as Flag[]) : [], reasons: cues };
  });
  return { verdicts, surface: surfaceTable(items), optionsOnly: [], solverAgreement: [] };
}

/** Key must be at least this many times longer than the next-longest option. */
export const LENGTH_GAP = 2;

/**
 * Per-item cue signals. "Longest" and "length outlier" are the same signal, so
 * counting both would double-vote; instead we require a strong length gap, or
 * the key alone repeating words of the stem.
 */
export function cueSignals(it: Item): string[] {
  const out: string[] = [];
  const lens = it.options.map((o) => [...o].length);
  const keyLen = lens[it.key]!;
  const others = lens.filter((_, i) => i !== it.key);
  const nextLongest = Math.max(...others);
  if (keyLen >= LENGTH_GAP * nextLongest) out.push(`key is ${(keyLen / nextLongest).toFixed(1)}x longer than any other option`);
  const overlapBot = surfaceBots.find((b) => b.name === 'stem-overlap')!;
  if (uniqueHit(overlapBot.pick(it), it.key)) out.push('only the key repeats words from the stem');
  // Word-count gap (idea from the Ders 7 exercise): a key that is a full sentence
  // among one-word options gives itself away even when its letters are few.
  const words = it.options.map(wordCount);
  const keyWords = words[it.key]!;
  const mostOtherWords = Math.max(...words.filter((_, i) => i !== it.key));
  if (keyWords >= WORD_GAP * mostOtherWords) out.push(`key has ${keyWords} words, every other option at most ${mostOtherWords}`);
  return out;
}

/** Key must have at least this many times as many words as every other option. */
export const WORD_GAP = 3;

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Per-item rules:
 * - suspect-key: every full solver picked the same option and it is not the key.
 * - ambiguous: a full solver says more than one option is acceptable.
 * - solver-split: full solvers disagree with each other and at least one rejects the key.
 * - cue-leak: the key is far longer than every other option, or only the key repeats stem words.
 *
 * The options-only LLM is reported only in aggregate. A model that knows the
 * language can often pick the right inflected form without the stem, which is
 * not a flaw of the item; rule-based bots carry no language knowledge.
 */
export async function runAudit(
  items: Item[], full: FullSolver[], optionsOnly: OptionsSolver[] = [],
): Promise<AuditResult> {
  if (full.length < 2) throw new Error('need at least two independent full solvers');

  const fullAnswers = new Map<string, FullAnswer[]>();
  for (const it of items) {
    fullAnswers.set(it.id, await Promise.all(full.map((s) => s.solve(toFullView(it)))));
  }

  const verdicts: ItemVerdict[] = items.map((it) => {
    const answers = fullAnswers.get(it.id)!;
    const flags: Flag[] = [];
    const reasons: string[] = [];
    const choices = answers.map((a) => a.choice);
    const allSame = choices.every((c) => c === choices[0]);

    if (allSame && choices[0] !== it.key) {
      flags.push('suspect-key');
      reasons.push(`all ${answers.length} solvers chose ${choices[0]}, key is ${it.key}`);
    }
    const multi = answers.filter((a) => a.multipleCorrect || a.acceptable.length > 1);
    if (multi.length > 0) {
      flags.push('ambiguous');
      reasons.push(`acceptable per solver: ${multi.map((a) => `[${a.acceptable.join(',')}]`).join(' ')}`);
    }
    if (!allSame && choices.some((c) => c !== it.key)) {
      flags.push('solver-split');
      reasons.push(`choices ${choices.join('/')}, key ${it.key}`);
    }
    const cues = cueSignals(it);
    if (cues.length > 0) {
      flags.push('cue-leak');
      reasons.push(cues.join('; '));
    }
    return { id: it.id, flags, reasons };
  });

  const chance = chanceRate(items.map((it) => it.options.length));
  const surface = surfaceTable(items);

  const optionsResults: StrategyResult[] = [];
  for (const s of optionsOnly) {
    let hits = 0;
    for (const it of items) if ((await s.solve(toOptionsView(it))).choice === it.key) hits++;
    optionsResults.push(judge(s.name, hits, items.length, chance));
  }

  const solverAgreement = full.map((s, i) => ({
    name: s.name,
    agree: items.filter((it) => fullAnswers.get(it.id)![i]!.choice === it.key).length,
    total: items.length,
  }));

  return { verdicts, surface, optionsOnly: optionsResults, solverAgreement };
}
