# Case study: auditing a language-learning test bank with blind solvers

This tool grew out of quality work on a private Russian course for Turkish speakers (a mobile app with placement tests, unit quizzes and vocabulary cards). The course content and its answer keys stay private. This page shares only the aggregate numbers and the lessons, which apply to any multiple-choice bank.

## 1. A wrong copy produces a confident wrong key

The placement test's A2 key was generated from an older duplicate of the content; a corrected copy existed elsewhere in the source. Every automated check passed, because the key matched *a* source exactly.

Blind solving (two solvers, key hidden) found **19 wrong keys** in the A2 section.

**Lesson:** "matches the source" is not "correct" when the source has more than one copy. Each answer now has a single home that stores the correct option text plus both blind solvers' evidence, and the published key is generated only from it.

## 2. Rule bots said "clean"; an options-only LLM scored 60%

82 hand-written vocabulary cards (Russian word, four Turkish meanings) passed every rule bot: longest/shortest option, multi-word option, opposite pairs, sound-alikes. All stayed at or below 29% (chance 25%).

An LLM that saw **no Russian at all**, only the four Turkish meanings, picked the right one **60%** of the time. A random sample of existing cards, as a baseline, scored **28%**.

Why: the correct option read like a dictionary entry, while the hand-written distractors read like invented explanations. Rule bots cannot see style.

**Lesson:** rule bots are necessary but not sufficient. Add an options-only LLM, and always pair its number with a baseline from content you trust; one number on its own cannot be read.

## 3. Fixing one leak opened another

A reviewer advised writing distractors from the same semantic field as the answer. After that rewrite, the options-only solver went **from 22% to 45%**. The writer had created two new patterns:

- **center option**: each distractor changes one feature of the answer, so the answer is the intersection of what the distractors share;
- **opposite pair**: one distractor is the answer's opposite, so "one of this pair is right" doubles the odds.

Three revision rounds later the solver was at **30%** (control set: 29%).

**Lesson:** every distractor revision runs both checks together, the blind reviewer and the options-only solver. Either one alone pushes the content toward the other's blind spot.

## 4. A test that looks like measurement is worse than none

A first version of a verb-conjugation quiz was withdrawn before release: a bot that knew no Russian could answer **77-80%** of it. The second version passed. A regression test now fails the build if those units ever lose their quiz.

## 5. One pair of solvers is noisy

Across different solver pairs on the same item version, the share of items judged "both options correct" moved between **24% and 36%**. Decisions are made only from at least two independent pairs, reporting the mean, the range, and the items flagged by both pairs.

## 6. What the seeded demo adds

The bundled 40-item set reproduces these failure modes in miniature, with ground truth:

- 15 of 16 planted flaws are caught, with no false alarms on the 24 clean items.
- The miss (`q30`) is a **shared error**: both solvers chose the same wrong case form as the planted key. Blind solving finds disagreements, not errors that everyone makes. Different model families and a human pass on high-stakes items are the mitigation.
- The options-only LLM reached **53%** on the set (chance 25%), mostly on inflection items where a fluent reader can pick the right form without the stem. That is why it is reported for the whole set and never used as a per-item flag.
- To prove the checks can fail, the test suite corrupts the key of each clean item in turn and requires the audit to flag it, and the suspect-key rule was disabled once to confirm that three tests turn red.
