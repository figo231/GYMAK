# Release 45: evidence audit of nutrition, weight and water

Findings table: current behaviour, what evidence supports, what changed, source. "Practical default" means a number that is not a trial result.

| # | Area | Before | Evidence | Change | Source |
|---|------|--------|----------|--------|--------|
| 1 | Calorie target | No floor (50 kg woman on cut: 1050 kcal) | Guidelines: low-calorie diets 1,200-1,600 kcal, below ~1,000-1,200 only under supervision | Floor 1200 women / 1500 men (practical default) in store target and macro calculator | https://www.nhlbi.nih.gov/files/docs/guidelines/prctgd_c.pdf ; https://healthwell.eani.org.uk/healthtopic/healthy-weight/very-low-calorie-diets |
| 2 | Deficit/surplus kcal-per-kg | 32/29 kcal/kg, unlabelled | Deficit ~500 kcal/day gives about 0.5-1 lb/week; not for everyone | Labelled as practical default in code and copy | https://www.mayoclinic.org/healthy-lifestyle/weight-loss/in-depth/calories/art-20048065 |
| 3 | Protein | Coach hardcoded 1.8/2.0 g/kg, differing from goal table | 1.6 g/kg plateau for gains; 1.6-2.0 common range | Coach uses the same GOAL_MODES table as the Food page; kidney/pregnancy line added | https://pubmed.ncbi.nlm.nih.gov/28698222/ ; https://pubmed.ncbi.nlm.nih.gov/28642676/ |
| 4 | Fat share | Unsourced | AMDR fat 20-35% of energy | Source comment | https://www.nationalacademies.org/news/report-offers-new-eating-and-physical-activity-targets-to-reduce-chronic-disease-risk |
| 5 | Weekly rate / goal path | Rate from >=3 days of data; "behind" told user to speed up; any target accepted | Daily weight noise from water; 0.5-1%/week suggested for athletes | Needs >=7 days; new "unrealistic" status above 1%/week loss or 0.5%/week gain (practical defaults) | https://pubmed.ncbi.nlm.nih.gov/21558571/ |
| 6 | Goal weight | No check | WHO underweight is BMI < 18.5 | Warning (never blocks) after saving a goal under BMI 18.5 | https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight |
| 7 | BMI | Shown without caveat | WHO cut-offs; BMI does not separate muscle from fat | Caveat in code and coach reply | same WHO link |
| 8 | Water | 2500 ml for everyone, no basis | EFSA adequate total water 2.0 L women, 2.5 L men including food; no 8-glass rule | Default 2000 ml women, 2500 men; card note says drink to thirst | https://www.efsa.europa.eu/en/press/news/nda100326 |
| 9 | Tips | 22 tips with unsupported claims (cardio order, "25% more", holiday weight, friend doubles adherence, juice, etc.) | Dennis 2010, Al Khatib 2017, Paluch 2022, Robinson 2013, Burke 2011 | Rewritten modestly with effect size and "association" wording | https://pubmed.ncbi.nlm.nih.gov/19661958/ ; https://pubmed.ncbi.nlm.nih.gov/27804960/ ; https://pubmed.ncbi.nlm.nih.gov/35247352/ ; https://pubmed.ncbi.nlm.nih.gov/23446890/ ; https://pubmed.ncbi.nlm.nih.gov/21185970/ |
| 10 | Caffeine | Dose without safety limit | EFSA: 400 mg/day adults, 200 mg/day pregnant; studied 3-6 mg/kg | Added limits and pregnancy caution | https://www.efsa.europa.eu/en/topics/topic/caffeine ; https://pubmed.ncbi.nlm.nih.gov/33388079/ |
| 11 | Vitamin D, omega-3 | "common even in Egypt"; dose claim | Regional data, abstract only | Softened, doctor line (blood thinners) | https://link.springer.com/article/10.1186/s12982-025-00993-w |
| 12 | Ramadan | Fixed water and timing advice | Training evidence limited | No magic number, dizziness/doctor line | https://pubmed.ncbi.nlm.nih.gov/31960369/ (found by search, not fully read) |
| 13 | Coach injury | "Rest and ice first 48 h" | PEACE & LOVE advises against routine ice/NSAIDs | Reworded plus doctor line | https://pubmed.ncbi.nlm.nih.gov/31377722/ |
| 14 | Coach meal timing | "carbs around training" | Anabolic window small, total intake dominates | Softened | https://pubmed.ncbi.nlm.nih.gov/23360586/ |
| 15 | Sleep | "7-8 h" | >=7 h for adults | Reworded | https://pubmed.ncbi.nlm.nih.gov/26039963/ |
| 16 | Nutrition streak | Adherent at 60-115% of target | Practical default | 80-115% | none (practical default) |
| 17 | Dashboard food bar | Fixed 2500 kcal scale | n/a | Real daily target | n/a |
| 18 | Food DB | No provenance | Atwater check on 143 entries: 0 outliers; spot-checks match USDA-style values | Comment only, values untouched | USDA FoodData Central |
| 19 | Food page and macro calculator | No disclaimer | Estimates only | Note: general estimate, check 2-3 week trend, doctor if pregnant, <18, diabetes, kidney etc. | n/a |

Left alone: guidedDiet.js (Mifflin-St Jeor, 1500 floor, specialist gating) https://pubmed.ncbi.nlm.nih.gov/2305711/

Thin evidence: meal timing, Ramadan training, Egyptian vitamin D prevalence, holiday weight gain (NEJM full text not read, no numbers cited), the 1%/0.5% weekly caps and 80% adherence band (practical defaults).
Not reviewed in depth: Help/Warmup pages, challenges copy, onboarding Tour, Measurements body-fat (no estimator found).
