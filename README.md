# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/xxintt/token-radar-20261208/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/xxintt/token-radar-20261208/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar: every protocol without a token, ranked by what its token would be worth.

## What it does

`main.ts` reads the sealed DefiLlama snapshot (`input/snapshot.json`, 758 protocols as of 2026-11-14), scores every pre-token protocol with model `radar-2`, and writes the ranked board to `board.json` plus a static dashboard to `dashboard/`.

The board covers the whole 40-protocol watchlist and every other rankable pre-token protocol below the $50M floor — 178 rows in all. Live-token protocols are kept apart in their own view at the market's own values.

## The model (radar-2)

```
implied = TVL × category multiple × growth × maturity × breadth
```

- **Category multiple**: for each category, the median market-cap / TVL ratio of its live-token protocols (Dexs ≈ 0.34, Lending ≈ 0.13, Liquid Staking ≈ 0.04). Categories with fewer than three live protocols use the global median (0.214). Clamped to [0.05, 2.0]. No protocol name is ever special-cased.
- **Growth**: 1 + clamped 7-day TVL change × 0.5 (clamped to −60%…+120%).
- **Maturity**: 0.6 + min(age, 1095 days) / 1095 × 0.4. Longer with no token, more value still unissued.
- **Breadth**: 1 + 0.05 per extra chain, at most 1.20.

Each row also carries a six-step farm plan with a cost and a time per step, derived from the protocol's own category, chains, TVL and age.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Node 22, standard library only. The program runs twice and both runs write the same bytes.

## Dashboard

`dashboard/` is a static page (no network): the ranked board with search, category/chain filters, a watchlist toggle and sorting; a detail view for each protocol with the value breakdown and its farm plan; the already-trading comparison; and the methodology, including the full category-multiples table.

An implied value is this radar's own claim from the snapshot's figures. The board does not predict whether or when any protocol issues a token.
