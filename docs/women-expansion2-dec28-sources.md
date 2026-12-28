# Women's section, round 2 (2026-12-28): cardio, nutrition, and the tip-to-source audit

Built on top of `feat/women-2026-12-27` (428b8c5). Scope: 2 women-only cardio
programs, 3 nutrition notes with their library cards, 4 nutrition/cardio tips,
and a map that ties every women's tip to the card it rests on. No exercises, no
layout changes, nothing published.

## 1. Cardio programs

| Program | Shape | Why it exists |
|---|---|---|
| `w-cardio-low-impact-3` | 3 days, no jumping: brisk treadmill walk, bike, incline walk + shadow boxing | The shared cardio plans lean on rope, burpees and sprints. Many women avoid impact because of leaking, knees or preference, and the app had nothing for them |
| `w-cardio-strength-4` | 4 days: 2 cardio + 2 weight days | The app had cardio plans and lifting plans, never the two together, which is exactly what the WHO guideline recommends as a package |

Both use only ids that already ship (cardio exercises are shared, the strength
exercises are women-only), so no new frames are needed. Days stay inside
`PROGRAM_DAY_LIMITS` (6 exercises, 22 sets).

Evidence:
- WHO 2020 guidelines on physical activity: 150 to 300 minutes of moderate
  activity a week plus muscle-strengthening activity on 2 or more days.
  Card `who-2020-guidelines`, https://pubmed.ncbi.nlm.nih.gov/33239350/
- Pelvic floor training improves urinary incontinence (31 trials, 1817 women):
  Dumoulin, Cacciari & Hay-Smith 2018, Cochrane. Card
  `dumoulin-2018-pelvic-floor`, https://pubmed.ncbi.nlm.nih.gov/30288727/
- Intervals vs continuous cardio for fat loss, at equal fat loss in less time:
  Wewege 2017, already in the library as `wewege-2017`.
- Fasted cardio is not better: Schoenfeld 2014, card `schoenfeld-2014-fasted`.
- Copy in both programs states that fat loss is whole-body, never from one spot
  (Vispute 2011, `vispute-2011`).

Honest limit written into the copy: the four days add up to about 60 minutes of
cardio, not 150, so the description tells the user to add walks on rest days.

## 2. Nutrition notes and cards

| Note | Numbers used | Source | Card |
|---|---|---|---|
| الكالسيوم | 1,000 mg/day at 19 to 50, 1,200 mg at 51 to 70 | NIH Office of Dietary Supplements, Calcium fact sheet (RDA table) | `ods-calcium` |
| فيتامين د | 15 mcg (600 IU)/day to 70, 20 mcg (800 IU) after | NIH ODS, Vitamin D fact sheet (RDA table) | `ods-vitamin-d` |
| البروتين للستات | about 1.6 g/kg/day, gains plateau there | Morton et al. 2018 meta-analysis (49 trials) | `morton-2018` |

The two ODS fact sheets were opened and the numbers read from their RDA tables,
not recalled. Neither note tells anyone to supplement: both end at a doctor or a
test.

## 3. Tips and the source audit

Four tips added (calcium, vitamin D, no-jump cardio, fasted cardio), each with
its English string.

New file `src/lib/content/womenTipSources.js` maps every one of the 20 women's
tips to the card it rests on. A test fails if a tip has no entry, or if the entry
points at a card that is not in `src/data/scienceCards.json`. That closes the gap
where a tip could carry a number with no way back to a source.

Mapping summary: iron tips → `sim-2019-iron`; calcium → `ods-calcium`; vitamin D
→ `ods-vitamin-d`; bone → `brooke-wavell-2022-bone`; pelvic floor →
`dumoulin-2018-pelvic-floor`; low energy → `mountjoy-2023-reds`; protein →
`morton-2018`; creatine → `kreider-2017`; cycle → `colenso-semple-2023`;
muscle-size myths → `roberts-2020`; glute volume → `schoenfeld-2017-volume`;
cardio volume → `who-2020-guidelines`; fasted cardio → `schoenfeld-2014-fasted`.

## 4. Exercises that still need real images

Not built, because every exercise in this app ships with two photographic frames
plus a guide, and a new exercise without them would either break the women's
tests or show a demo that is not the movement. These are the exact candidates,
in the order they close a real gap in the women's catalog:

| Candidate id | Movement | Muscle | Venue | Why |
|---|---|---|---|---|
| `w-cable-pull-through` | Cable pull-through | glutes | gym | The glute plans lean on hip thrust and kickbacks; a hip-hinge glute option with cable load is missing |
| `w-machine-row` | Seated machine row | back | gym | Women's back work is all dumbbell, cable and barbell; a machine row is the beginner-friendly option |
| `w-nordic-curl-assisted` | Assisted Nordic curl | hamstrings | home | Hamstrings only get leg curls today; a bodyweight eccentric option is missing |
| `w-step-down` | Slow step-down | quads, glutes | home | Single-leg control work for knees; pairs with the existing step-up |
| `w-farmer-carry` | Farmer carry | grip, core | home | Grip and trunk carry work is absent from every women's program |
| `w-back-extension-glute` | Glute-focused back extension | glutes, lower back | gym | Posterior-chain option without a barbell |

Each one needs: 2 frames in the same photographic style (adult woman, teal top,
black leggings, studio light, no identifiable face), a guide with an ACE source,
Arabic and English copy, and a program slot that keeps the day inside the limits.

## 5. Not done on purpose

- No merge and no publish: the branch stays local to `feat/women2-2026-12-28`
  plus its parent `feat/women-2026-12-27`.
- No layout, colour or spacing changes: a separate agent owns the visual pass.
- No calorie or macro formula changes: the women's floor (1,200 kcal) and the
  goal-mode numbers were already reviewed in release 45.
