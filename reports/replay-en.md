# Audit report (replay)

## Flagged items

| Item | Flags | Why |
|---|---|---|
| q01 | ambiguous, solver-split | acceptable per solver: [1,2] [1,2]; choices 2/1, key 2 |
| q02 | cue-leak | key is 7.8x longer than any other option; only the key repeats words from the stem; key has 7 words, every other option at most 1 |
| q03 | suspect-key | all 2 solvers chose 0, key is 3 |
| q04 | suspect-key | all 2 solvers chose 3, key is 0 |
| q07 | suspect-key | all 2 solvers chose 0, key is 2 |
| q10 | ambiguous | acceptable per solver: [1,2] [1,2] |
| q11 | suspect-key | all 2 solvers chose 3, key is 0 |
| q13 | cue-leak | key is 6.6x longer than any other option; key has 10 words, every other option at most 1 |
| q14 | ambiguous | acceptable per solver: [1,2] [1,2] |
| q15 | ambiguous | acceptable per solver: [1,2] [1,2] |
| q16 | cue-leak | key is 4.9x longer than any other option; key has 9 words, every other option at most 1 |
| q21 | cue-leak | key is 5.1x longer than any other option; only the key repeats words from the stem; key has 8 words, every other option at most 1 |

12 of 24 items flagged.

## Solver agreement with the published key

- solver-a: 20/24
- solver-b: 19/24

## Rule-based surface bots (no language knowledge)

| Strategy | Hits | Rate | Chance | p (one-sided) | Leak? |
|---|---|---|---|---|---|
| longest-option | 6/24 | 25% | 25% | 0.578 | no |
| shortest-option | 5/24 | 21% | 25% | 0.753 | no |
| length-outlier | 6/24 | 25% | 25% | 0.578 | no |
| stem-overlap | 8/24 | 33% | 25% | 0.234 | no |

## Options-only LLM (stem hidden)

| Strategy | Hits | Rate | Chance | p (one-sided) | Leak? |
|---|---|---|---|---|---|
| options-only | 15/24 | 63% | 25% | 0.000 | **yes** |

> A model that knows the language can often pick the right inflected form without the stem.
> Read this row as "how much the options alone give away to a fluent reader", not as a defect count.

## Score against planted flaws

| Planted flaw | Caught | Missed |
|---|---|---|
| wrong-key | 4/4 | - |
| two-correct | 4/4 | - |
| cue-leak | 4/4 | - |

False alarms on clean items: 0/12

