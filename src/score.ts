import type { AuditResult } from './audit.js';
import type { Flag, Item, PlantedFlaw } from './types.js';

/** Which audit flag should catch each planted flaw. */
const EXPECTED: Record<PlantedFlaw['kind'], Flag[]> = {
  'wrong-key': ['suspect-key', 'solver-split'],
  'two-correct': ['ambiguous'],
  'cue-leak': ['cue-leak'],
};

export interface PlantedScore {
  kind: PlantedFlaw['kind'];
  planted: number;
  caught: number;
  missed: string[];
}

export interface Scorecard {
  byKind: PlantedScore[];
  /** Clean items that got any flag: false alarms. */
  falseAlarms: string[];
  cleanTotal: number;
}

/** Score the audit against the dataset's ground truth. Only possible on a seeded set. */
export function scoreAgainstPlanted(items: Item[], result: AuditResult): Scorecard {
  const flagsOf = new Map(result.verdicts.map((v) => [v.id, v.flags]));
  const byKind = (Object.keys(EXPECTED) as PlantedFlaw['kind'][]).map((kind) => {
    const planted = items.filter((it) => it.planted?.kind === kind);
    const missed = planted
      .filter((it) => !EXPECTED[kind].some((f) => flagsOf.get(it.id)?.includes(f)))
      .map((it) => it.id);
    return { kind, planted: planted.length, caught: planted.length - missed.length, missed };
  });
  const clean = items.filter((it) => !it.planted);
  const falseAlarms = clean.filter((it) => (flagsOf.get(it.id)?.length ?? 0) > 0).map((it) => it.id);
  return { byKind, falseAlarms, cleanTotal: clean.length };
}
