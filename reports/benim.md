# Audit report (rules only)

## Flagged items

| Item | Flags | Why |
|---|---|---|
| 2 | cue-leak | key is 6.6x longer than any other option; key has 10 words, every other option at most 1 |
| 4 | cue-leak | key is 4.8x longer than any other option; only the key repeats words from the stem; key has 9 words, every other option at most 1 |
| 5 | cue-leak | key is 8.0x longer than any other option; only the key repeats words from the stem; key has 7 words, every other option at most 1 |

3 of 5 items flagged.

> Rules-only mode: no LLM solvers ran, so wrong keys and ambiguous items were **not** checked.
> Only give-away options (cue leaks) are reported. Run with `--live` for the full audit.

## Rule-based surface bots (no language knowledge)

| Strategy | Hits | Rate | Chance | p (one-sided) | Leak? |
|---|---|---|---|---|---|
| longest-option | 3/5 | 60% | 25% | 0.104 | no |
| shortest-option | 0/5 | 0% | 25% | 1.000 | no |
| length-outlier | 3/5 | 60% | 25% | 0.104 | no |
| stem-overlap | 3/5 | 60% | 25% | 0.104 | no |

