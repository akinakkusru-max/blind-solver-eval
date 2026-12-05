/** A multiple-choice item as stored in the dataset. `key` is the published answer key (0-based). */
export interface Item {
  id: string;
  level?: string;
  stem: string;
  options: string[];
  key: number;
  /** Ground truth about a deliberately planted flaw. Never shown to solvers. */
  planted?: PlantedFlaw;
}

export type PlantedFlaw =
  | { kind: 'wrong-key'; trueKey: number }
  | { kind: 'two-correct'; alsoCorrect: number }
  | { kind: 'cue-leak' };

/** What a full blind solver sees: no key, no planted info. */
export interface FullView {
  id: string;
  stem: string;
  options: string[];
}

/** What an options-only solver sees: the stem is hidden. */
export interface OptionsView {
  id: string;
  options: string[];
}

export interface FullAnswer {
  id: string;
  choice: number;
  multipleCorrect: boolean;
  acceptable: number[];
  note?: string;
}

export interface OptionsAnswer {
  id: string;
  choice: number;
  note?: string;
}

export interface FullSolver {
  name: string;
  solve(view: FullView): Promise<FullAnswer>;
}

export interface OptionsSolver {
  name: string;
  solve(view: OptionsView): Promise<OptionsAnswer>;
}

export type Flag = 'suspect-key' | 'ambiguous' | 'solver-split' | 'cue-leak';

export interface ItemVerdict {
  id: string;
  flags: Flag[];
  reasons: string[];
}
