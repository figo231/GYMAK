# Women's section expansion (2026-12-27): what was added and what it rests on

Scope: 4 new women's programs, 6 new women's tips, 4 new women's notes with their
Science Library cards. No new exercises and no visual changes in this batch.

## Why these four programs

The women's catalog had 15 programs before this change, all in `fitness`,
`strength` or `cut`. Checked against the catalog (not from memory):

| Gap | What it meant for a user | Program added |
|---|---|---|
| No program with the `bulk` goal at all | The Programs screen has a تضخيم (building) tab; a woman tapped it and got an empty list | `w-bulk-4` (4 days, upper/lower twice) |
| No five-day or advanced option | Every women's plan was 2 to 4 days and beginner/intermediate | `w-bulk-glutes-5` (5 days, glutes + upper) |
| No two-day-a-week plan | The only 2-day plans were single-area add-ons (`w-region-*`) | `w-beginner-2` (2 days, full body, home) |
| No four-day home plan | Home plans were all 3 days | `w-home-dumbbell-4` (4 days, home with dumbbells) |

Every program uses only women-only exercises that already ship with their own
two image frames and guide, so nothing new needs art. Per-day authoring stays
inside `PROGRAM_DAY_LIMITS` in the store: at most 6 exercises, 22 sets, 5 leg
exercises, no repeated exercise in a day.

## Design rules and their evidence

| Decision | Evidence | Strength |
|---|---|---|
| Same training principles for women as for men, so a building block is built like any other hypertrophy block | Roberts, Nuckols & Krieger 2020, J Strength Cond Res. https://pubmed.ncbi.nlm.nih.gov/32218059/ | Moderate |
| Train each muscle twice a week in the 4-day plan | Schoenfeld, Ogborn & Krieger 2016, Sports Med, frequency meta-analysis. https://pubmed.ncbi.nlm.nih.gov/27102172/ | Moderate |
| 10 to 20 sets per muscle per week in the building plans | Schoenfeld, Ogborn & Krieger 2017, J Sports Sci, weekly-volume dose response. https://pubmed.ncbi.nlm.nih.gov/27433992/ | Moderate |
| 8 to 12 reps, add 2 to 10% load once the top of the range is beaten by 1 to 2 reps | ACSM 2009 position stand, progression models. https://pubmed.ncbi.nlm.nih.gov/19204579/ | Position stand |
| Heavier sets of 5 to 6 on the barbell lifts inside the advanced plan | Schoenfeld et al. 2017, J Strength Cond Res, load and strength. https://pubmed.ncbi.nlm.nih.gov/28834797/ | Moderate |
| 2 to 3 minutes rest between heavy sets | Schoenfeld et al. 2016, J Strength Cond Res, rest intervals. https://pubmed.ncbi.nlm.nih.gov/26605807/ | Thin for women; applied by extension |
| Protein about 1.6 g/kg/day named in the building copy | Morton et al. 2018, BJSM. https://pubmed.ncbi.nlm.nih.gov/28698222/ | Strong |
| Two full-body days a week as a valid minimum for a beginner who only has two days | Schoenfeld 2016 (above): twice a week beat once at equal volume. The 2-day plan spreads every muscle over both days | Moderate |
| No promise of building or losing in one spot | Vispute et al. 2011 (ab training did not reduce abdominal fat). https://pubmed.ncbi.nlm.nih.gov/21804427/ | Moderate (one 6-week trial) |

The set and rep numbers inside each day are practical authoring choices inside
those ranges, not values copied from a trial.

## New tips (6)

Added to `WOMEN_TIPS` in `src/lib/content/tips.js`, each with its English string
in `src/lib/i18n/enExtra.js`:

1. Iron deficiency is more common in women who train (15 to 35% of female athlete
   cohorts versus 5 to 11% of male cohorts, Sim et al. 2019), and a blood test
   beats guessing before any supplement.
2. Spreading protein over 3 to 4 meals of about 20 to 30 g makes the daily total
   easier to reach. Practical guidance; no trial is claimed for meal timing.
3. Resistance training loads bone, which matters at every age and especially
   before menopause (Brooke-Wavell et al. 2022).
4. Leaking urine when coughing or jumping responds to pelvic floor training
   (Dumoulin et al. 2018) and is not something to live with.
5. Eating far too little for the training done can change or stop the cycle
   (Mountjoy et al. 2023).
6. Creatine is not a hormone and adds strength alongside resistance training in
   women as in men (Kreider et al. 2017, ISSN position stand, already in the
   library as `kreider-2017`); anyone with a kidney condition is pointed to a
   doctor first.

## New notes (4)

Added to `WOMEN_NOTES` in `src/lib/content/womenNotes.js`, each with a card in
`src/data/scienceCards.json` and the same card mirrored in
`public/landing/science-data.json`:

| Note | Source | Card |
|---|---|---|
| الحديد والتعب | Sim et al. 2019, Eur J Appl Physiol, narrative review | `sim-2019-iron` |
| العظام | Brooke-Wavell et al. 2022, UK consensus statement, BJSM | `brooke-wavell-2022-bone` |
| قاع الحوض | Dumoulin, Cacciari & Hay-Smith 2018, Cochrane review | `dumoulin-2018-pelvic-floor` |
| طاقة قليلة والدورة | Mountjoy et al. 2023, IOC consensus on REDs, BJSM | `mountjoy-2023-reds` |

Each note ends at the app's usual line: general information, not a diagnosis, and
the app does not know her medical status. None of them changes a plan on its own.

## What was deliberately not done

- **No new exercises.** Every exercise in this app ships with two photographic
  frames plus a guide, and the women's tests require both frames to exist. Making
  new frames is an art job, not a copy job, so a new exercise without real frames
  would ship a broken or misleading demo. Candidates for the next batch, in the
  order they would close gaps: a hip-thrust variation on a machine, a chest-supported
  machine row, a seated hip abduction, a Nordic curl regression, a step-down.
- **No layout or styling changes.** A separate agent owns the visual pass on the
  app in this same round.
- **No new goal modes.** The existing `bulk` goal already exists for everyone; it
  was only missing a program.
