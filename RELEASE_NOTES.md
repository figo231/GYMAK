# Release 45: evidence audit (food, weight, water)

See docs/evidence-audit-45-sources.md for the findings table and sources.

BEHAVIOUR CHANGES (old -> new):
- Calorie target floor: none -> 1200 kcal women / 1500 kcal men (store target and macro calculator).
- Goal progress: rate needs >=7 days between weigh-ins (was 3); new "unrealistic" status above 1%/week loss or 0.5%/week gain; "behind" copy no longer says speed up.
- Nutrition streak: adherent band 80-115% of target (was 60-115%).
- Water default: women 2000 ml (was 2500), men 2500 unchanged.
- Dashboard food bar: scaled to the real daily target (was fixed 2500).
- Coach protein uses the same goal table as the Food page.
- Tips, supplements, Ramadan, coach copy reworded; doctor lines added.

## Release 44, cardio section for men and women

- 7 new shared cardio exercises (visible to both genders): treadmill-brisk-walk, treadmill-run, stair-climber, jump-rope, burpees, shadow-boxing, sprint-intervals. With the existing incline walk, bike, elliptical, rowing and mountain climbers, the library has 12 cardio moves. Guides 201 to 208. Each has Arabic and English copy, a guide with a source link and two images.
- 3 cardio programs for both genders (new "only: both" and a new Cardio tab in Programs): cardio-base-3 (beginner base), cardio-intervals-3 (interval fat-loss), cardio-conditioning-3 (conditioning). Men see 8 to 11 programs, women 16 to 19.
- Intensity guidance in the copy: talk test, weekly minutes (WHO 150 to 300 moderate). Evidence stated honestly: intervals save time rather than burn more fat, fasted cardio not shown better (thin, one small trial in young women), no spot fat loss.
- Machine moves left out: none. Images are AI-generated, not trainer-certified footage. Sources in docs/cardio-44-sources.md.
- Tests updated legitimately: guide counts 201 to 208, program counts, women's filter now accepts the "both" cardio programs, "Cardio" translation key. New tests/cardio-release44.test.js.

## Release 43, women's section expansion

- 18 new women-only exercises covering chest, back, shoulders, arms, legs, core: women's library 34 to 52, total guides 183 to 201. Women's gym subset 21 to 29.
- 7 new women's programs: w-upper-lower-4 (upper/lower, 4 days), w-strength-3 (strength, 3 days), w-fat-loss-4 (fat loss, 4 days), w-upper-focus-3 (upper body, 3 days), and three body-area programs: w-region-legs-2 (legs and glutes), w-region-core-2 (abs and core), w-region-arms-2 (arms and shoulders), 2 days each. Women's programs 8 to 15.
- Body-area view in the library for women: the existing muscle chips plus a new Glutes chip, with a note under them: strengthen and shape the muscles of this area, fat loss happens across the whole body.
- Each new exercise has Arabic and English copy, a guide with a source link, and two images. Sources in docs/women-expansion-42-sources.md.
- Inner-thigh-lift copy corrected: it no longer implies spot toning.
- Images are AI-generated, not trainer-certified footage. Women-only content stays hidden from men.

## APK24

- 35 additional gym exercises, total183, with Arabic/English guides. Women's gym subset21, full women-tagged library34.
- Compact messaging interface, logo watermark, protected editing and Edited marker. Report snapshots and block controls preserved.
- Native Update opens /welcome for the latest APK download.
- Cardio logs seconds without strength PRs or tonnage. Existing data retained.
- Two incorrect new illustrations hidden pending review. Generated illustrations are not trainer-certified footage.
- Install over the existing app, do not uninstall first.

## APK 21, combined exercise library update

- 18 women-specific exercises and five programs, with home/gym filters. Women-only content stays hidden from normal male accounts; the owner sees the full catalog.
- 296 generated start/end illustration frames across 148 exercises. Local compressed WebP assets replace the old uncertain-provenance photos.
- Removed muscle-drawing placeholders from library thumbnails. Exercise-detail target diagrams and the stats muscle heatmap remain unchanged.
- Existing exercise edits, training logs and custom media are preserved. Install over the existing app without uninstalling.
- Generated pose illustrations were visually reviewed but are not trainer-certified footage.

# مرحبًا بيك في نسخة GYMAK التجريبية (Beta) 🏋️

أهلًا بيك، وشكرًا إنك موافق تجرب GYMAK قبل أي حد تاني!

## إيه هو GYMAK؟

GYMAK تطبيق لتتبع تمارينك، وزنك، وأكلك — بواجهة عربية بالكامل. تقدر تستخدمه
كامل من غير ما تعمل حساب أصلاً (شغّال أوفلاين 100%)، أو تعمل حساب عشان
بياناتك تتزامن تلقائيًا بين موبايلك وأي جهاز تاني.

## النسخة دي (v1.0.0-beta.1) فيها إيه؟

- تحديث فوري بين الأجهزة — تسجّل حاجة من موبايلك، تلاقيها ظاهرة على أي جهاز
  تاني عندك من غير ما تحتاج تقفل وتفتح التطبيق تاني
- رفع صور البروفايل بقى أسرع وأنضف
- التطبيق بقى أسرع خصوصًا لو عندك بيانات كتير متراكمة

## مطلوب منك إيه بالظبط؟

استخدم التطبيق زي ما هتستخدمه عادي — سجّل تمارينك، وزنك، أكلك، جرّب تعمل
حساب وتسجّل دخول، جرّب تستخدمه لما النت يكون واقع. **أي حاجة حسّيت إنها
غريبة أو مش شغالة صح، بلّغنا عنها.**

لو عندك وقت، فيه قائمة اختبار تفصيلية (`TESTING_CHECKLIST.md`) لو حابب
تتابعها خطوة بخطوة — مش إجباري، بس بتساعدنا كتير.

## إزاي تبلّغ عن مشكلة؟

استخدم النموذج المرفق (`BUG_REPORT_TEMPLATE.md`) — حتى لو بس كتبت "حصل
كذا لما عملت كذا" من غير ما تملي كل الخانات، برضه مفيد جدًا. صورة سكرين شوت
أو فيديو قصير بيفرق معانا كتير.

شكرًا جزيلًا على وقتك — رأيك دلوقتي هو اللي هيخلي النسخة النهائية أحسن. 🙏
