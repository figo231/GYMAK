# Women's section, round 3 (2026-12-29): programs, nutrition notes, and where every number comes from

Branch `feat/women3-2026-12-29`, based on `web-production` at web-290059. No new
exercises (they need photographic frames, still waiting on Kareem's decision), no
layout changes, no merge and no publish.

## 1. Four programs, all from exercises that already ship

| Program | Shape | Gap it closes |
|---|---|---|
| `w-upper-lower-3` | 3 days: upper, lower, full body | A woman with exactly three days had to choose between a 2-day plan and a 4-day one; this trains every muscle twice in three sessions |
| `w-gym-2` | 2 days, gym machines and dumbbells | The only 2-day plan was home-only (`w-beginner-2`), so a woman with two gym days had nothing |
| `w-return-2` | 2 days, 2 sets per exercise, 10 to 12 reps, no heavy loading | Nothing in the catalog was built for coming back after a break; every plan assumed you could start at full volume |
| `w-core-3` | 3 short core days, 9 to 12 sets each | Core was only available as a 2-day add-on; this is the standalone version, and its copy says it is an add-on, not a replacement |

Every day stays inside `PROGRAM_DAY_LIMITS` (6 exercises, 22 sets, 5 leg
exercises), every exercise id already exists in the women's catalog, and the
tests check both.

## 2. Three nutrition notes

| Note | Numbers used | Card and URL |
|---|---|---|
| المية | 2 L/day adequate for adult women, 2.5 L for men, including water from food and other drinks | `efsa-water-2010`, https://www.efsa.europa.eu/en/en/nda100326 (EFSA dietary reference values for water, 2010) |
| الكافيين | 3 to 6 mg/kg benefits performance, lowest effective dose about 2 mg/kg, about 9 mg/kg linked to more side effects | `issn-caffeine-2021`, https://pubmed.ncbi.nlm.nih.gov/33388079/ (ISSN position stand, 2021) |
| الأكل حوالين التمرين | 4-week trial in 20 women found no fat-loss difference between fasted and fed cardio; protein about 1.6 g/kg | `schoenfeld-2014-fasted`, https://pubmed.ncbi.nlm.nih.gov/25429252/ plus `morton-2018` |

Each number in those notes was read from the card's own summary in
`src/data/scienceCards.json` before it was written, not recalled. The caffeine
note deliberately does not quote a 400 mg daily ceiling, because that ceiling is
not in this card; only the performance dose range is.

## 3. Four tips, each mapped to a card

| Tip | Number | Card |
|---|---|---|
| Water | 2 L/day for adult women | `efsa-water-2010` |
| Caffeine | 3 to 6 mg/kg | `issn-caffeine-2021` |
| Sleep | 7 hours or more, regularly | `watson-2015-sleep` |
| Deficit size | above about 500 kcal/day blocks lean-mass gain | `murphy-2022` |

`src/lib/content/womenTipSources.js` now maps all 24 women's tips to a card, and
`tests/women-expansion3-dec29.test.js` fails if a tip is missing from the map or
points at a card that does not exist. That is the mechanism behind "no number
without a source": the tips screen has no room for a link, so the map is the link.

## 4. Landing page

`public/landing.html` counted 25 women's programs; with four more it now reads
29 (women's own programs plus the three shared cardio plans and `glutes-tone`,
which is what the store actually returns for a female profile). A test compares
that number with the live catalog, so it cannot drift again silently.

## 5. Still waiting on a decision

The six exercises from the previous round (`w-cable-pull-through`,
`w-machine-row`, `w-nordic-curl-assisted`, `w-step-down`, `w-farmer-carry`,
`w-back-extension-glute`) need two photographic frames each in the existing
women's style. Nothing in this round touches them.
