# blind-solver-eval

**Find wrong answer keys, ambiguous items and give-away options in multiple-choice tests before your learners do.**

Answer keys get copied from the wrong source, two options turn out to be correct, and test writers leave cues that let anyone pass without the skill. `blind-solver-eval` audits a test with three independent checks:

| Check | Sees | Catches |
|---|---|---|
| **Two blind solvers** (different LLMs) | stem + options, never the key | wrong keys (both agree on another option), ambiguous items (a solver accepts two options), splits |
| **Rule-based surface bots** | options (+ stem words), no language knowledge | length gaps, the key echoing the stem, position/length bias across the set |
| **Options-only LLM** | options only, stem hidden | how much the options alone give away |

Every rate is compared with chance and a one-sided exact binomial test, so a lucky streak on a small set is not reported as a leak.

## Results on the bundled seeded set

40 synthetic Russian items (A1-B1). 24 are clean; 16 carry a flaw planted on purpose. The audit does not see which.

| Planted flaw | Caught |
|---|---|
| Wrong key (6) | 5 |
| Two correct options (4) | 4 |
| Give-away option (6) | 6 |
| **False alarms on the 24 clean items** | **0** |

The one miss is instructive: on `q30` both solvers made the *same* grammar mistake as the planted key, so they agreed with it. Blind solving cannot catch an error the solvers share. See [CASE_STUDY.md](CASE_STUDY.md) for this and for lessons from auditing a production test bank.

Full output: [`reports/replay.md`](reports/replay.md).

## Quick start

```bash
npm install
npm run audit        # replay mode: uses recorded answers, no API key, runs offline
npm test             # 16 tests, including "break a clean key on purpose, the audit must flag it"
```

Live mode calls the Claude API (two different models as the two solvers):

```bash
cp .env.example .env   # then put your key in .env, never in code
npm run audit:live -- --items path/to/your-items.json
```

### Item format

```json
{ "id": "q01", "stem": "Я ___ в Москве.", "options": ["живу", "живёт", "живёшь", "живут"], "key": 0 }
```

`planted` is optional and only used to score the audit on a seeded set.

## How the flags work

- **suspect-key**: every solver chose the same option, and it is not the key.
- **ambiguous**: a solver says more than one option is fully acceptable.
- **solver-split**: the solvers disagree and at least one rejects the key. Worth a human look.
- **cue-leak**: the key is at least 2x longer than every other option, or only the key repeats words from the stem.

The options-only LLM is reported for the whole set, not per item. A model that knows the language can often pick the right inflected form without the stem; that is not a flaw of the item, and treating it as one floods the report with false alarms.

## Project layout

```
src/audit.ts     flag rules
src/surface.ts   rule-based bots
src/stats.ts     chance, binomial test, leak rule
src/solvers.ts   replay + live (Claude API, structured output) solvers
src/score.ts     score the audit against planted flaws
data/            seeded items + recorded solver answers
tests/           unit tests, scorecard lock, mutation test
```

## Limits

- Solvers that share an error with the key leave it unflagged (the `q30` case). Use models from different families and add a human reviewer for items the bank depends on.
- The cue-leak rule was tightened once after the first run (two bots were double-counting the same length signal). The 24 clean items are therefore in-sample for that rule.
- 40 items is a demonstration, not a benchmark.

## License

MIT

---

### Türkçe özet

Çoktan seçmeli testlerde yanlış cevap anahtarını, iki doğru şıklı soruyu ve cevabı ele veren şıkkı bulan araç. Anahtarı görmeyen iki bağımsız LLM çözücü, dil bilmeyen kural botları ve yalnız şıkları gören bir LLM'i birlikte kullanır. Her oran şans düzeyiyle ve binom testiyle karşılaştırılır. Örnek sette bilerek konmuş 16 kusurdan 15'i yakalandı; temiz 24 maddede yanlış alarm yok. Kaçan tek madde, iki çözücünün de anahtarla aynı hatayı yaptığı maddedir.
