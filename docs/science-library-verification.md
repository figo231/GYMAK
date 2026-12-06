# Science Library: verification report

Date: 2026-12-05. Branch feature/science-library. Every card was checked against the opened source: title, authors, year, and the numbers quoted in the Arabic summary. Summaries use only what the abstract or page says. No source was added from memory.

Method note: PubMed pages were opened with the page fetch tool; 9 of them returned empty on direct fetch (transient) and were read from the same PubMed URL through the search index excerpt. curl from the sandbox gets 203 from PubMed (normal, non-authoritative) and 403 from mayoclinic.org, healthwell.eani.org.uk, nationalacademies.org and nejm.org (bot blocking) and 429 from efsa.europa.eu (rate limit). Those pages did return full content through the fetch tool, except nejm.org (search excerpt only). Visitors on normal browsers are not expected to be blocked, but this was not tested from a real browser for those 5.

| # | id | year | title | notes |
|---|----|------|-------|-------|
| 1 | nhlbi-practical-guide-2000 | 2000 | Practical Guide to the Identification, Evaluation, and Treatment of Overweight and Obesity | guide says 1,000-1,200 kcal for most women; GYMAK floor 1,200/1,500 is an app default |
| 2 | nhlbi-clinical-guidelines | unconfirmed | Treatment Guidelines: Clinical Guidelines on the Identification, Evaluation, and Treatment | year not on page, shown as unconfirmed |
| 3 | garthe-2011 | 2011 | Effect of two different weight-loss rates on body composition and strength and power-relat | this PMID is Garthe 2011, not Helms 2014 |
| 4 | mayo-counting-calories-2024 | 2024 | Counting calories: Get back to weight-loss basics | verified |
| 5 | nhs-vlcd | unconfirmed | Very Low Calorie Diets | year not on page, shown as unconfirmed |
| 6 | mifflin-1990 | 1990 | A new predictive equation for resting energy expenditure in healthy individuals | verified |
| 7 | nasem-macronutrient-ranges-2002 | 2002 | Report Offers New Eating and Physical Activity Targets To Reduce Chronic Disease Risk | verified |
| 8 | morton-2018 | 2018 | A systematic review, meta-analysis and meta-regression of the effect of protein supplement | erratum exists on PubMed; 1.6 g/kg is a plateau, not a requirement |
| 9 | issn-protein-2017 | 2017 | International Society of Sports Nutrition Position Stand: protein and exercise | verified |
| 10 | efsa-water-2010 | 2010 | EFSA sets European dietary reference values for nutrient intakes | verified |
| 11 | dennis-2010 | 2010 | Water consumption increases weight loss during a hypocaloric diet intervention in middle-a | verified |
| 12 | efsa-caffeine | 2015 | Caffeine (EFSA scientific opinion on the safety of caffeine, May 2015) | year from the opinion date in page text (May 2015) |
| 13 | issn-caffeine-2021 | 2021 | International society of sports nutrition position stand: caffeine and exercise performanc | verified |
| 14 | kreider-2017 | 2017 | International Society of Sports Nutrition position stand: safety and efficacy of creatine  | verified |
| 15 | hassan-2025 | 2025 | Prevalence of vitamin D deficiency in the Arab countries: a systematic review and meta-ana | verified |
| 16 | who-obesity-factsheet | 2026 | Obesity and overweight (WHO fact sheet) | page states 25/30 only; 18.5 is NOT on this page (see WHO TRS 894 card) |
| 17 | who-trs-894-2000 | 2000 | Obesity: preventing and managing the global epidemic. Report of a WHO Consultation (WHO Te | verified |
| 18 | peace-love-2020 | 2020 | Soft-tissue injuries simply need PEACE and LOVE | PubMed year 2020 (BJSM 54(2), Jan 2020), brief said 2019; no abstract on PubMed, content read on bjsm.bmj.com |
| 19 | acsm-2009-progression | 2009 | American College of Sports Medicine position stand. Progression models in resistance train | verified |
| 20 | schoenfeld-2016-frequency | 2016 | Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic R | verified |
| 21 | schoenfeld-2017-volume | 2017 | Dose-response relationship between weekly resistance training volume and increases in musc | verified |
| 22 | schoenfeld-2017-load | 2017 | Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training: A Sys | verified |
| 23 | schoenfeld-2016-rest | 2016 | Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained | verified |
| 24 | roberts-2020 | 2020 | Sex Differences in Resistance Training: A Systematic Review and Meta-Analysis | verified |
| 25 | aragon-2013 | 2013 | Nutrient timing revisited: is there a post-exercise anabolic window? | first author is Aragon, not Schoenfeld |
| 26 | who-2020-guidelines | 2020 | World Health Organization 2020 guidelines on physical activity and sedentary behaviour | verified |
| 27 | acsm-2011-garber | 2011 | American College of Sports Medicine position stand. Quantity and quality of exercise for d | verified |
| 28 | wewege-2017 | 2017 | The effects of high-intensity interval training vs. moderate-intensity continuous training | verified |
| 29 | sloth-2013 | 2013 | Effects of sprint interval training on VO2max and aerobic exercise performance: A systemat | verified |
| 30 | reed-2014 | 2014 | The talk test: a useful tool for prescribing and monitoring exercise intensity | verified |
| 31 | schoenfeld-2014-fasted | 2014 | Body composition changes associated with fasted versus non-fasted aerobic exercise | verified |
| 32 | vispute-2011 | 2011 | The effect of abdominal exercise on abdominal fat | verified |
| 33 | murphy-2022 | 2022 | Energy deficiency impairs resistance training gains in lean mass but not strength: A meta- | verified |
| 34 | watson-2015-sleep | 2015 | Recommended Amount of Sleep for a Healthy Adult: A Joint Consensus Statement of the Americ | PubMed abstract has no 7 h figure; figure verified in the joint statement copy PMC4442216 (J Clin Sleep Med 2015) |
| 35 | alkhatib-2017 | 2017 | The effects of partial sleep deprivation on energy balance: a systematic review and meta-a | verified |
| 36 | paluch-2022 | 2022 | Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts | verified |
| 37 | robinson-2013 | 2013 | Eating attentively: a systematic review and meta-analysis of the effect of food intake mem | verified |
| 38 | burke-2011 | 2011 | Self-monitoring in weight loss: a systematic review of the literature | verified |
| 39 | helander-2016 | 2016 | Weight Gain over the Holidays in Three Countries | direct fetch failed; title, authors, date and results read from the NEJM page excerpt returned by search and PubMed record 27653588 exists; site blocks scripted access; not checked for corrections or retractions; co-author Wansink |
| 40 | abaidia-2020 | 2020 | Effects of Ramadan Fasting on Physical Performance: A Systematic Review with Meta-analysis | verified |
| 41 | chamari-2019 | 2019 | Optimizing training and competition during the month of Ramadan: Recommendations for a hol | verified |
| 42 | bell-2023-deload | 2023 | Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach | verified on PubMed 37730925 and PMC10511399 (authors, year, Sports Med Open 9:87, 34/29/21 coach rounds) |
| 43 | colenso-semple-2023 | 2023 | Current evidence shows no influence of women's menstrual cycle phase on acute strength performance or adaptations to resistance exercise training | verified on PMC10076834 (4 authors, 2023, Front Sports Act Living) |
| 44 | mottola-2018-pregnancy | 2018 | 2019 Canadian guideline for physical activity throughout pregnancy | verified on bjsm.bmj.com/content/52/21/1339 (150 min/week over 3+ days, absolute and relative contraindications, 12 reviews and 104 RCTs). Year note: the guideline's title says 2019, the BJSM issue is 2018; the card shows the title year in the title and the journal year in the venue, and the in-app note says both. |

## Counts
- On the page: 43 references (29 studies, 14 official/institutional pages), 12 fields. Three were added on the gap-fix branch: Bell 2023, Colenso-Semple 2023 and Mottola 2018. Helander 2016 was on the page in the first version and was removed at the owner's instruction on 2026-12-05 (see below). It stays in the table for the record.
- Fully verified (title, authors, year match the opened source): 39.
- Verified with a caveat shown above: 5 before the removal, 4 on the page now (nhlbi-clinical-guidelines, nhs-vlcd, helander-2016, watson-2015-sleep, who-obesity-factsheet).
- Left off the page: Helander 2016 only (removed, see above); nothing else from the review docs. Added 5 sources that were in my review notes but not in the repo docs: Kreider 2017, Chamari 2019, NBK2004, Helander 2016, WHO TRS 894 (all opened).

## Mismatches and problems (documented, not guessed)
1. Helms 2014: no Helms reference exists in our review docs. The weight-loss-rate link (PMID 21558571) opens Garthe et al. 2011, so the card is titled Garthe 2011. No Helms card was made.
2. PEACE & LOVE: the brief says 2019; PubMed lists 2020 Jan (Br J Sports Med 54(2):72-73). Card shows 2020.
3. The anabolic window paper is Aragon & Schoenfeld 2013 (first author Aragon), not Schoenfeld 2013.
4. WHO obesity fact sheet does not contain the 18.5 underweight cut-off. The app (profileLogic.js comment, goalWeightWarning copy) and docs/evidence-audit-45-sources.md cite that page for it. The 18.5 figure is in WHO TRS 894 (2000), added as its own card. The app comment and doc should be corrected in a later release; not changed here because this branch touches no app code.
5. Watson 2015: the PubMed abstract has no 7 h number; verified via the joint statement in J Clin Sleep Med (PMC4442216).
6. NHLBI practical guide says 1,000-1,200 kcal for most women and 1,200-1,600 for men; GYMAK floor (1,200 / 1,500) is the app's own default and the card says so.
7. Morton 2018: has an erratum on PubMed; the 1.6 g/kg figure is shown as a plateau seen in supplement trials, not a requirement.
8. Two cards (NBK2004, NHS very-low-calorie page) show no year because the opened page states none.
9. Helander 2016 could not be opened directly and was only read through a search excerpt; retraction or correction status was not checked. REMOVED from the page; the entry is only in this table.

## Added in the gap-fix branch

- bell-2023-deload (2023): Bell L, Strafford B, Coleman M, Korakakis PA, Nolan D. Sports Med Open 9:87. Title, authors, year, PMID 37730925 and the Delphi numbers (34, 29 and 21 coaches; the consensus definition) read on PubMed and on the open full text PMC10511399. It is an expert-consensus study, not a trial. It backs the stalled-lift note in the workout screen, which offers options and says the evidence is opinion.
| 44 | nni-food-tables-egypt | 1996 | Food Composition Tables for Egypt (National Nutrition Institute, Egypt) | printed tables are not online. Verified the table and its edition through two FAO pages that record it: the FAO food-composition index entry and the FAO/INFOODS Middle East list. The per-100 g values the app uses were read from a third-party machine-readable transcription of the workbook, NOT from the printed book, and the card says that in its note. Not claimed as verified values. |
