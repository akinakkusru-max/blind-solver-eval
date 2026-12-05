# Audit report (replay)

## Flagged items

| Item | Flags | Why |
|---|---|---|
| q01 | cue-leak | key is 2.0x longer than any other option; only the key repeats words from the stem; key has 3 words, every other option at most 1 |
| q08 | cue-leak | key is 4.8x longer than any other option; only the key repeats words from the stem; key has 5 words, every other option at most 1 |
| q09 | suspect-key | all 2 solvers chose 1, key is 3 |
| q10 | suspect-key | all 2 solvers chose 0, key is 1 |
| q11 | cue-leak | key is 4.2x longer than any other option; only the key repeats words from the stem; key has 5 words, every other option at most 1 |
| q15 | cue-leak | key is 5.6x longer than any other option; only the key repeats words from the stem; key has 8 words, every other option at most 1 |
| q16 | suspect-key | all 2 solvers chose 0, key is 1 |
| q17 | cue-leak | key is 5.5x longer than any other option; only the key repeats words from the stem; key has 8 words, every other option at most 1 |
| q23 | suspect-key, ambiguous | all 2 solvers chose 2, key is 1; acceptable per solver: [1,2] [1,2] |
| q24 | ambiguous | acceptable per solver: [0,1] [0,1] |
| q28 | suspect-key, ambiguous, cue-leak | all 2 solvers chose 2, key is 3; acceptable per solver: [2,3] [2,3]; key is 2.5x longer than any other option |
| q36 | cue-leak | key is 7.0x longer than any other option; key has 6 words, every other option at most 1 |
| q37 | suspect-key | all 2 solvers chose 2, key is 0 |
| q38 | ambiguous | acceptable per solver: [1,2] [1,2] |
| q39 | suspect-key | all 2 solvers chose 2, key is 3 |

15 of 40 items flagged.

## Solver agreement with the published key

- solver-a: 33/40
- solver-b: 33/40

## Rule-based surface bots (no language knowledge)

| Strategy | Hits | Rate | Chance | p (one-sided) | Leak? |
|---|---|---|---|---|---|
| longest-option | 15/40 | 38% | 25% | 0.054 | no |
| shortest-option | 7/40 | 18% | 25% | 0.904 | no |
| length-outlier | 14/40 | 35% | 25% | 0.103 | no |
| stem-overlap | 14/40 | 35% | 25% | 0.103 | no |

## Options-only LLM (stem hidden)

| Strategy | Hits | Rate | Chance | p (one-sided) | Leak? |
|---|---|---|---|---|---|
| options-only | 21/40 | 53% | 25% | 0.000 | **yes** |

> A model that knows the language can often pick the right inflected form without the stem.
> Read this row as "how much the options alone give away to a fluent reader", not as a defect count.

## Score against planted flaws

| Planted flaw | Caught | Missed |
|---|---|---|
| wrong-key | 5/6 | q30 |
| two-correct | 4/4 | - |
| cue-leak | 6/6 | - |

False alarms on clean items: 0/24

