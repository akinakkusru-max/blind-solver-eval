# blind-solver-eval

[![CI](https://github.com/akinakkusru-max/blind-solver-eval/actions/workflows/ci.yml/badge.svg)](https://github.com/akinakkusru-max/blind-solver-eval/actions/workflows/ci.yml)

**Find wrong answer keys, ambiguous items and give-away options in multiple-choice tests before your learners do.**

![Checking a four-question CSV file: the free rules-only check flags the two questions whose right answer gives itself away](https://raw.githubusercontent.com/akinakkusru-max/blind-solver-eval/main/docs/demo.gif)

Answer keys get copied from the wrong source, two options turn out to be correct, and test writers leave cues that let anyone pass without the skill. `blind-solver-eval` audits a test with three independent checks:

| Check | Sees | Catches |
|---|---|---|
| **Two blind solvers** (different LLMs) | stem + options, never the key | wrong keys (both agree on another option), ambiguous items (a solver accepts two options), splits |
| **Rule-based surface bots** | options (+ stem words), no language knowledge | length gaps, the key echoing the stem, position/length bias across the set |
| **Options-only LLM** | options only, stem hidden | how much the options alone give away |

Every rate is compared with chance and a one-sided exact binomial test, so a lucky streak on a small set is not reported as a leak.

## Results on the bundled seeded sets

Two synthetic sets, each with flaws planted on purpose. The audit does not see which items carry them.

| Planted flaw | Russian (40 items, A1-B1) | English (24 items, B1) |
|---|---|---|
| Wrong key | 5 / 6 | 4 / 4 |
| Two correct options | 4 / 4 | 4 / 4 |
| Give-away option | 6 / 6 | 4 / 4 |
| **False alarms on clean items** | **0 / 24** | **0 / 12** |

The one miss is instructive: on Russian `q30` both solvers made the *same* grammar mistake as the planted key, so they agreed with it. Blind solving cannot catch an error the solvers share. See [CASE_STUDY.md](CASE_STUDY.md) for this and for lessons from auditing a production test bank.

Full output: [`reports/replay.md`](reports/replay.md), [`reports/replay-en.md`](reports/replay-en.md).

## Check your own test for free

The rule checks need no API key and run offline. Put your questions in a CSV file:

```csv
id,stem,A,B,C,D,key
1,She ___ to work every day.,goes,go,going,gone,A
2,Why were you late?,Because the bus broke down on the way to work.,Yes.,Blue.,Twelve.,A
```

`key` can be a letter (`A`), a number from 1 (`1`) or the exact text of the right option. Then run:

```bash
npx github:akinakkusru-max/blind-solver-eval your-test.csv
```

This finds give-away options only. Finding wrong keys and ambiguous items needs the LLM solvers (`--live`). See [`examples/sample.csv`](examples/sample.csv).

## Run from source

```bash
npm install
npm run audit          # Russian demo, recorded answers, no API key
npm run audit:en       # English demo
npm test               # 31 tests, including "break a clean key on purpose, the audit must flag it"
```

Live mode calls the Claude API, with two different models as the two solvers:

```bash
cp .env.example .env   # then put your key in .env, never in code
npm run audit:live -- your-test.csv
```

> **Status:** live mode is written and type-checked but has not yet been run against the API. The demo numbers above come from recorded answers (see `data/recordings*.json` for how they were made).

### JSON item format

```json
{ "id": "q01", "stem": "Я ___ в Москве.", "options": ["живу", "живёт", "живёшь", "живут"], "key": 0 }
```

`key` is 0-based in JSON. `planted` is optional and only used to score the audit on a seeded set.

## How the flags work

- **suspect-key**: every solver chose the same option, and it is not the key.
- **ambiguous**: a solver says more than one option is fully acceptable.
- **solver-split**: the solvers disagree and at least one rejects the key. Worth a human look.
- **cue-leak**: the key is at least 2x longer than every other option, has at least 3x as many words as every other option, or is the only option that repeats words from the stem.

The options-only LLM is reported for the whole set, not per item. A model that knows the language can often pick the right inflected form without the stem; that is not a flaw of the item, and treating it as one floods the report with false alarms.

## Project layout

```
src/cli.ts       command line (rules / replay / live)
src/load.ts      CSV and JSON loading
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
- 64 items across two languages is a demonstration, not a benchmark.
- The options-only LLM scored 53% (Russian) and 63% (English) against 25% chance, mostly on inflection items a fluent reader can solve without the stem. That is why it is never used as a per-item flag.

## License

MIT

---

### Türkçe özet

Çoktan seçmeli testlerde yanlış cevap anahtarını, iki doğru şıklı soruyu ve cevabı ele veren şıkkı bulan araç. Anahtarı görmeyen iki bağımsız LLM çözücü, dil bilmeyen kural botları ve yalnız şıkları gören bir LLM'i birlikte kullanır. Her oran şans düzeyiyle ve binom testiyle karşılaştırılır. Rusça ve İngilizce iki örnek sette bilerek konmuş 28 kusurdan 27'si yakalandı; temiz maddelerde yanlış alarm yok. Kaçan tek madde, iki çözücünün de anahtarla aynı hatayı yaptığı maddedir. Kendi sınavını ücretsiz denetlemek için soruları bir CSV dosyasına yazıp `npx github:akinakkusru-max/blind-solver-eval sinavim.csv` komutunu çalıştırabilirsin; bu mod yalnız cevabı ele veren şıkları bulur.
