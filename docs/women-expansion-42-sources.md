# Women's section expansion (release 43): evidence and sources

Scope: 18 new women-only exercises, 7 new women's programs (4 goal programs, 3 body-area programs), 36 new image frames.
Everything below is what the design rests on. Where evidence is thin, it says so.

## Design rules and their evidence

| Decision | Evidence | Strength |
|---|---|---|
| Train each muscle at least twice a week (upper/lower 4 days, fat loss 4 days, upper focus 3 days) | Schoenfeld, Ogborn & Krieger 2016, Sports Med, frequency meta-analysis. Twice a week beat once a week when volume was equated. Three vs two is undetermined. https://pubmed.ncbi.nlm.nih.gov/27102172/ | Moderate |
| Weekly sets per muscle in the 10+ range for hypertrophy programs | Schoenfeld, Ogborn & Krieger 2017, J Sports Sci, dose-response of weekly volume. Higher weekly volume gave more growth. https://pubmed.ncbi.nlm.nih.gov/27433992/ | Moderate |
| Same training principles for women as for men | Roberts, Nuckols & Krieger 2020, J Strength Cond Res. Similar hypertrophy and lower-body strength gains by sex, upper-body relative gains favored women. https://pubmed.ncbi.nlm.nih.gov/32218059/ | Moderate. No strong evidence that "women-specific" programming is needed. |
| Beginners 8-12 reps, add 2-10% load once the target reps are exceeded by 1-2; large and multi-joint lifts first | ACSM 2009 position stand, progression models. https://pubmed.ncbi.nlm.nih.gov/19204579/ | Position stand (expert consensus plus trials) |
| Strength program uses 5-6 reps on the main lifts | Schoenfeld et al. 2017, J Strength Cond Res. Heavier loads gave more strength; hypertrophy was similar across loads. https://pubmed.ncbi.nlm.nih.gov/28834797/ | Moderate |
| Longer rests (about 3 min) on heavy lifts | Schoenfeld et al. 2016, J Strength Cond Res. 3 min beat 1 min for strength and quad growth, in trained men. https://pubmed.ncbi.nlm.nih.gov/26605807/ | Thin for women. Applied by extension. |
| Fat-loss program keeps lifting heavy-ish and keeps the deficit moderate (under about 500 kcal/day) | Murphy & Koehler 2022, Scand J Med Sci Sports. Larger deficits blocked lean-mass gain; strength was kept. https://pubmed.ncbi.nlm.nih.gov/34623696/ | Moderate |
| Protein about 1.6 g/kg/day quoted in the fat-loss and strength copy | Morton et al. 2018, BJSM. Gains plateau near 1.6 g/kg. https://pubmed.ncbi.nlm.nih.gov/28698222/ | Strong |
| No ab or "toning" exercise is promised to burn fat from one area. Core is kept to a small share of sets in the fat-loss plan | Vispute et al. 2011, J Strength Cond Res. Six weeks of ab training did not reduce abdominal fat. https://pubmed.ncbi.nlm.nih.gov/21804427/ | Moderate (one trial, 6 weeks) |

## New exercises
Form cues for each of the 18 exercises come from the ACE Exercise Library page stored in that exercise's `source` field (src/lib/content/womenExpansion42.js, shown in the guide screen). ACE is a certifying body, not a trial. Form cues are practitioner consensus. No claim about muscle activation is made beyond the primary mover.

Ids: w-incline-pushup, w-incline-db-press, w-one-arm-db-row, w-assisted-pullup, w-face-pull, w-rear-delt-raise, w-overhead-triceps-ext, w-hammer-curl, w-db-rdl, w-goblet-squat, w-seated-leg-curl, w-standing-calf-raise, w-plank, w-dead-bug, w-barbell-squat, w-barbell-bench-press, w-barbell-deadlift, w-barbell-row.

## Existing women's content reviewed
Changed:
- `inner-thigh-lift`: the old copy said it targets an area that is "hard to reach in normal exercises". Nothing supports that, and it reads as spot toning. Copy now says it works the adductors and that no exercise burns fat from one spot (Arabic and English).

Flagged, not changed (needs Kareem's decision, because changing them reshapes shipped programs):
- Three older programs (w-hips-thighs, w-gym-glutes, w-glute-focus-4) have only one upper-body day a week. Evidence favors two sessions a week per muscle (checked by counting days in the shipped templates). They are glute-focused by design, so I left them. The new w-upper-lower-4 and w-upper-focus-3 cover upper body twice or more.
- "Sumo squat targets the inner thigh" (sumo-squat-db copy): stance width has not shown a clear shift in muscle use in the studies I know of. I did not re-verify this one in this release. Treat as unsupported until checked.
- Program names with "تشكيل" (toning) are marketing language. The training itself is ordinary resistance training and is fine.

## Images
The 36 frames are AI-generated photographic figures in the same style as the existing women's frames (adult woman, teal top, black leggings, studio light, no identifiable face). They are not trainer-certified footage. A few show a face partly in profile. Deadlift start and end frames, and calf-raise range, are the least distinct pair and are worth a human look.

## Body-area view and wording
Regions: chest, back, shoulders, legs, glutes (new chip, matches legs exercises whose main or secondary muscle is glutes), arms, abs and core, cardio. Body-area programs: legs and glutes, abs and core, arms and shoulders, 2 days a week each (twice-a-week frequency per Schoenfeld 2016 above).
Wording rule: area copy says strengthen and shape the muscles of the area. It never says fat comes off that area. Fat loss is attached to whole-body training and the calorie side (Murphy and Koehler 2022; Vispute 2011, https://pubmed.ncbi.nlm.nih.gov/21804427/ shows ab training did not reduce abdominal fat). Legs and glutes, and arms and shoulders, are labelled as mixed programs in their copy. Evidence caveat: the spot-reduction evidence is limited to short trials, but no trial shows a benefit from aiming fat loss at an area.
