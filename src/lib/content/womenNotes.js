// Women-specific notes shown in the exercises screen for female profiles only.
// Every note carries its source. None of this is a diagnosis or a plan: the
// pregnancy note is a gate to the user's own doctor, because the app does not
// know her status. Wording follows the sources, not the app's own opinion.
export const WOMEN_NOTES_SOURCES = {
  cycle: {
    label: "Colenso-Semple et al., Frontiers in Sports and Active Living, 2023",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10076834/",
  },
  pregnancy: {
    label: "Mottola et al., 2019 Canadian guideline for physical activity throughout pregnancy (Br J Sports Med, 2018)",
    url: "https://bjsm.bmj.com/content/52/21/1339",
  },
  iron: {
    label: "Sim et al., Iron considerations for the athlete: a narrative review (Eur J Appl Physiol, 2019)",
    url: "https://pubmed.ncbi.nlm.nih.gov/31055680/",
  },
  bone: {
    label: "Brooke-Wavell et al., Strong, steady and straight: UK consensus statement on physical activity and exercise for osteoporosis (Br J Sports Med, 2022)",
    url: "https://bjsm.bmj.com/content/56/15/837",
  },
  pelvicFloor: {
    label: "Dumoulin, Cacciari & Hay-Smith, Cochrane review: pelvic floor muscle training for urinary incontinence in women (2018)",
    url: "https://pubmed.ncbi.nlm.nih.gov/30288727/",
  },
  lowEnergy: {
    label: "Mountjoy et al., 2023 IOC consensus statement on Relative Energy Deficiency in Sport (REDs) (Br J Sports Med, 2023)",
    url: "https://bjsm.bmj.com/content/57/17/1073",
  },
  calcium: {
    label: "NIH Office of Dietary Supplements, Calcium fact sheet for health professionals",
    url: "https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional",
  },
  vitaminD: {
    label: "NIH Office of Dietary Supplements, Vitamin D fact sheet for health professionals",
    url: "https://ods.od.nih.gov/factsheets/vitamind-HealthProfessional/",
  },
  protein: {
    label: "Morton et al., A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength (Br J Sports Med, 2018)",
    url: "https://pubmed.ncbi.nlm.nih.gov/28698222/",
  },
  water: {
    label: "EFSA, Dietary reference values for water (2010)",
    url: "https://www.efsa.europa.eu/en/press/news/nda100326",
  },
  caffeine: {
    label: "Guest et al., International society of sports nutrition position stand: caffeine and exercise performance (J Int Soc Sports Nutr, 2021)",
    url: "https://pubmed.ncbi.nlm.nih.gov/33388079/",
  },
  aroundTraining: {
    label: "Schoenfeld et al., Body composition changes associated with fasted versus non-fasted aerobic exercise (J Int Soc Sports Nutr, 2014)",
    url: "https://pubmed.ncbi.nlm.nih.gov/25429252/",
  },
};

export const WOMEN_NOTES = [
  {
    id: "cycle",
    cardId: "colenso-semple-2023",
    titleAr: "الدورة والتكرارات",
    titleEn: "Your cycle and your program",
    bodyAr:
      "مفيش دليل قوي إن تغيير التمرين حسب مرحلة الدورة بيحسّن النتيجة. مراجعة شاملة في 2023 شافت إن معظم الدراسات اللي بتقول فيه فرق منهجيتها ضعيفة، والخلاصة إن البرنامج يتظبط على أساس انتِ، مش على أساس اليوم من الشهر. لو أعراضك بتأثر على تمرينك، سجّليها وعدّلي لو محتاجة.",
    bodyEn:
      "There is no strong evidence that changing your training by menstrual cycle phase improves results. A 2023 umbrella review found most studies claiming a difference were low quality, and concluded a program should be built around you rather than the day of the month. If symptoms affect your training, note them and adjust if you need to.",
    source: WOMEN_NOTES_SOURCES.cycle,
  },
  {
    id: "pregnancy",
    cardId: "mottola-2018-pregnancy",
    titleAr: "الحمل",
    titleEn: "Pregnancy",
    bodyAr:
      "الإرشاد الكندي للنشاط البدني خلال الحمل (عنوانه 2019، ونُشر في BJSM سنة 2018): الحامل اللي مفيش عندها موانع تعمل 150 دقيقة نشاط متوسط الشدة في الأسبوع، موزّعة على 3 أيام على الأقل. الموانع المطلقة معناها مفيش مجهود شديد، والموانع النسبية معناها تناقشي الفوايد والمخاطر مع دكتورة الحمل الأول. التطبيق مش عارف حالتك، فاسألي دكتورتك قبل ما تكملي.",
    bodyEn:
      "The 2019 Canadian guideline for physical activity throughout pregnancy (published in BJSM in 2018): a pregnant woman with no contraindications should get at least 150 minutes of moderate-intensity activity a week, spread over at least 3 days. Absolute contraindications mean no strenuous activity; relative ones mean discussing the benefits and risks with your obstetric provider first. This app does not know your status, so ask your doctor before continuing.",
    source: WOMEN_NOTES_SOURCES.pregnancy,
  },
  {
    id: "iron",
    cardId: "sim-2019-iron",
    titleAr: "الحديد والتعب",
    titleEn: "Iron and tiredness",
    bodyAr:
      "نقص الحديد من أشيع أسباب التعب في الست اللي بتتمرن: في مراجعة 2019 كان حوالي 15 لـ35% من الرياضيات عندهم نقص حديد، مقابل 5 لـ11% من الرياضيين. المجهود الشديد بيرفع هرمون الهبسيدين بعد التمرين لساعات، والهرمون ده بيقلل امتصاص الحديد، فالوجبة الغنية بالحديد بعيدة عن التمرين التقيل أحسن. الحديد من العدس والسبانخ والكبدة بيتمتص أحسن مع حاجة فيها فيتامين C، والشاي والقهوة مع الأكل بيقللوا الامتصاص. متاخديش مكمل حديد من غير تحليل، لأن زيادة الحديد مضرة: اسألي دكتورة عن صورة دم كاملة وفيريتين لو بتتعبي بسرعة.",
    bodyEn:
      "Iron deficiency is one of the commonest reasons women who train feel tired: in a 2019 review about 15 to 35% of female athletes were deficient, against 5 to 11% of male athletes. Hard training raises the hormone hepcidin for hours afterwards, and hepcidin lowers iron absorption, so an iron-rich meal is better placed away from a heavy session. Iron from lentils, spinach and liver is absorbed better with a source of vitamin C, and tea or coffee with a meal lowers absorption. Do not take an iron supplement without a test, because too much iron is harmful: ask a doctor for a full blood count and ferritin if you tire quickly.",
    source: WOMEN_NOTES_SOURCES.iron,
  },
  {
    id: "bone",
    cardId: "brooke-wavell-2022-bone",
    titleAr: "العظام",
    titleEn: "Your bones",
    bodyAr:
      "تمارين المقاومة والحركات اللي فيها تحميل للعظام (زي القفز الخفيف والمشي السريع) بتحفّز العظام، ومعاها تمارين التوازن اللي بتقلل الوقوع. ده إجماع بريطاني 2022 لناس عندهم هشاشة عظام، ونفس المبدأ بينفع كوقاية في كل عمر. لو عندك هشاشة أو كسر قديم من غير سبب قوي، الإجماع بينصح بتجنب الانحناء الشديد للعمود الفقري في التمرين وفي الحياة اليومية، فاسألي دكتورتك قبل حركات زي الكرانش أو اللف بوزن. التطبيق مش خطة علاج لهشاشة.",
    bodyEn:
      "Resistance training and moves that load the bones (such as light jumping and brisk walking) stimulate bone, together with balance work that reduces falls. This is a 2022 UK consensus statement written for people who have osteoporosis, and the same principle works as prevention at any age. If you have osteoporosis or an old fracture from a minor cause, the statement advises avoiding deep spinal flexion in training and daily life, so ask your doctor before moves like crunches or loaded twisting. The app is not a treatment plan for osteoporosis.",
    source: WOMEN_NOTES_SOURCES.bone,
  },
  {
    id: "pelvic-floor",
    cardId: "dumoulin-2018-pelvic-floor",
    titleAr: "قاع الحوض",
    titleEn: "Pelvic floor",
    bodyAr:
      "لو بيسرب بول وانتي بتسعلي أو بتقفزي أو بتحملي تقيل، ده مش حاجة لازم تتعايشي معاها. مراجعة كوشران 2018 (31 تجربة و1817 ست) لقت إن تمارين قاع الحوض بتحسّن سلس البول بشكل واضح مقارنة بعدم العلاج، خصوصًا في السلس الإجهادي والمختلط. التطبيق مش بيعلمك التمرين ده، وأخصائية علاج طبيعي تقدر تعلمك الطريقة الصح وتتابعك.",
    bodyEn:
      "If you leak urine when you cough, jump or lift something heavy, that is not something you have to live with. A 2018 Cochrane review (31 trials, 1817 women) found pelvic floor muscle training clearly improves urinary incontinence compared with no treatment, especially for stress and mixed incontinence. The app does not teach this training, and a pelvic health physiotherapist can teach you the right technique and follow you up.",
    source: WOMEN_NOTES_SOURCES.pelvicFloor,
  },
  {
    id: "low-energy",
    cardId: "mountjoy-2023-reds",
    titleAr: "طاقة قليلة والدورة",
    titleEn: "Low energy and your cycle",
    bodyAr:
      "لما الأكل يكون قليل جدًا بالنسبة لمجهودك، الجسم بيدخل حالة طاقة منخفضة، وده ممكن يأثر على الدورة والهرمونات والعظام والأداء، وده اللي بيسميه بيان اللجنة الأولمبية الدولية 2023 REDs. من العلامات: دورة اتأخرت أو وقفت، تعب مستمر، وإصابات متكررة. الحل مش عجز أكبر في الأكل: كلّمي دكتورة وزوّدي الأكل والراحة.",
    bodyEn:
      "When you eat far too little for the training you do, the body ends up in low energy availability, which can affect your cycle, hormones, bones and performance; the 2023 International Olympic Committee consensus statement calls this REDs. Signs include a late or missing period, constant tiredness and repeated injuries. The answer is not a bigger calorie deficit: talk to a doctor and eat more, with more rest.",
    source: WOMEN_NOTES_SOURCES.lowEnergy,
  },
  {
    id: "calcium",
    cardId: "ods-calcium",
    titleAr: "الكالسيوم",
    titleEn: "Calcium",
    bodyAr:
      "احتياج الست من الكالسيوم 1000 مجم في اليوم من 19 لـ50 سنة، وبيوصل 1200 مجم من 51 لـ70 سنة (توصيات الأكاديمية الوطنية للعلوم الأمريكية). اللبن والزبادي والجبنة القريش مصادر غنية، وفيه مصادر نباتية زي السمسم والطحينة والتين والبروكلي. تمرين المقاومة بيساعد العظام تستخدم الكالسيوم وتحافظ على كثافتها، والتكميل بالكالسيوم لوحده من غير نقص مش بديل عن أكل متنوع. لو بتاخدي مكمل، خليه في حدود الاحتياج وما تتعديهوش من غير دكتورة.",
    bodyEn:
      "Women need 1,000 mg of calcium a day from 19 to 50, rising to 1,200 mg from 51 to 70 (US National Academies recommendations). Milk, yoghurt and cottage cheese are rich sources, and plant sources include sesame and tahini, figs and broccoli. Resistance training helps bone use calcium and keep its density, and a calcium supplement on its own is not a substitute for a varied diet when you are not deficient. If you take a supplement, keep it within the requirement and do not exceed it without a doctor.",
    source: WOMEN_NOTES_SOURCES.calcium,
  },
  {
    id: "vitamin-d",
    cardId: "ods-vitamin-d",
    titleAr: "فيتامين د",
    titleEn: "Vitamin D",
    bodyAr:
      "احتياج البالغين من فيتامين د 15 ميكروجرام في اليوم (600 وحدة دولية) لحد 70 سنة، وبيزيد لـ20 ميكروجرام (800 وحدة) بعد كده. الشمس مصدر مهم، والأكل فيه فيتامين د بكميات قليلة (سمك دهني وصفار البيض وألبان مدعمة). فيتامين د مهم لامتصاص الكالسيوم وللعظام والعضل. متاخديش جرعات عالية من غير تحليل: الزيادة منه مضرة، فاسألي دكتورة عن التحليل لو مش بتتعرضي للشمس.",
    bodyEn:
      "Adults need 15 mcg of vitamin D a day (600 IU) up to age 70, and 20 mcg (800 IU) after that. Sunlight is a major source, and food carries small amounts (oily fish, egg yolk, fortified dairy). Vitamin D matters for calcium absorption, bone and muscle. Do not take high doses without a test, because too much is harmful: ask a doctor about testing if you get little sun.",
    source: WOMEN_NOTES_SOURCES.vitaminD,
  },
  {
    id: "protein",
    cardId: "morton-2018",
    titleAr: "البروتين للستات",
    titleEn: "Protein for women",
    bodyAr:
      "احتياج البروتين مش أقل عند الستات: تحليل تجميعي لـ49 تجربة (Morton 2018) لقى إن مكمل البروتين بيزوّد العضل والقوة مع تمرين المقاومة، والزيادة بتوقف عند حوالي 1.6 جرام لكل كيلو من وزن الجسم في اليوم. يعني ست وزنها 60 كيلو محتاجة حوالي 96 جرام بروتين في اليوم لو بتتمرن بأوزان. الأهم هو المجموع اليومي، لكن توزيعه على 3 لـ4 وجبات بيسهّل الوصول له.",
    bodyEn:
      "Women do not need less protein: a meta-analysis of 49 trials (Morton 2018) found protein supplementation increases muscle and strength alongside resistance training, with gains levelling off around 1.6 g per kg of body weight per day. A woman weighing 60 kg who lifts needs about 96 g of protein a day. The daily total matters most, and spreading it over 3 to 4 meals makes it easier to reach.",
    source: WOMEN_NOTES_SOURCES.protein,
  },
  {
    id: "water",
    cardId: "efsa-water-2010",
    titleAr: "المية",
    titleEn: "Water",
    bodyAr:
      "المرجع الأوروبي (EFSA 2010) بيقول إن 2 لتر مية في اليوم كافية للست البالغة، و2.5 لتر للراجل، وده شامل السوائل اللي في الأكل والمشروبات التانية مش المية لوحدها. الحاجة بتزيد مع الحر والتمرين والرضاعة. التطبيق بيستخدم 2 لتر كهدف افتراضي للستات، وده هدف عملي مش رقم محسوب لجسمك. علامة بسيطة إنك شارية: لون البول فاتح.",
    bodyEn:
      "The European reference (EFSA 2010) says 2 litres of water a day is adequate for adult women and 2.5 for men, and that includes water from food and other drinks, not drinking water alone. Needs rise with heat, training and breastfeeding. The app uses 2 litres as the default target for women, which is a practical target rather than a number calculated for your body. A simple sign you are hydrated: pale urine.",
    source: WOMEN_NOTES_SOURCES.water,
  },
  {
    id: "caffeine",
    cardId: "issn-caffeine-2021",
    titleAr: "الكافيين",
    titleEn: "Caffeine",
    bodyAr:
      "جرعات الكافيين اللي بتفيد الأداء في الدراسات بين 3 و6 مجم لكل كيلو من وزن الجسم، وأقل جرعة فعالة حوالي 2 مجم/كجم، والجرعات العالية جدًا (حوالي 9 مجم/كجم) مرتبطة بأعراض جانبية أكتر. يعني ست وزنها 60 كيلو: من 120 لـ360 مجم في اليوم حول التمرين. الكافيين مش سحري: بيفرق شوية في التمرين، ومش بيحرق دهون لوحده، وقلة النوم بتضيّع الفايدة. لو حامل أو عندك مشكلة في القلب أو ضغط، اسألي دكتورة قبل الجرعات العالية.",
    bodyEn:
      "Caffeine doses that helped performance in studies are 3 to 6 mg per kg of body weight, the lowest effective dose is about 2 mg/kg, and very high doses (about 9 mg/kg) are linked to more side effects. For a 60 kg woman that is 120 to 360 mg a day around training. Caffeine is not magic: it makes a small to moderate difference to training, does not burn fat on its own, and poor sleep cancels the benefit. If you are pregnant or have a heart condition or high blood pressure, ask a doctor before higher doses.",
    source: WOMEN_NOTES_SOURCES.caffeine,
  },
  {
    id: "around-training",
    cardId: "schoenfeld-2014-fasted",
    titleAr: "الأكل حوالين التمرين",
    titleEn: "Eating around training",
    bodyAr:
      "التمرين على معدة فاضية مش بيحرق دهون أكتر: تجربة 4 أسابيع على 20 ست ما لقتش فرق في دهون الجسم بين الكارديو الصايم وغير الصايم. اللي بيفرق هو مجموع الأكل على مدار اليوم. عمليًا: لو التمرين خفيف أو متوسط ومش بيضايقك، مفيش مشكلة تمرني قبل الأكل. لو تمرين تقيل أو حديد، وجبة فيها بروتين وكارب قبلها بساعة أو ساعتين بتخليك أقوى، وبروتينك اليومي حوالي 1.6 جرام لكل كيلو بيساعد العضل يكبر.",
    bodyEn:
      "Training on an empty stomach does not burn more fat: a 4-week trial in 20 women found no difference in body fat between fasted and fed cardio. What matters is your total intake over the day. In practice: if the session is easy or moderate and it does not bother you, training before eating is fine. For a hard session or weights, a meal with protein and carbs an hour or two before makes you stronger, and a daily protein intake of about 1.6 g per kg helps muscle grow.",
    source: WOMEN_NOTES_SOURCES.aroundTraining,
  },
];

export const WOMEN_NOTES_GATE_AR =
  "الكلام ده معلومات عامة، مش تشخيص ولا بديل عن دكتور. لو حامل أو بعد ولادة أو عندك أعراض، اسألي دكتورتك قبل ما تغيّري تمرينك.";
export const WOMEN_NOTES_GATE_EN =
  "This is general information, not a diagnosis and not a substitute for a doctor. If you are pregnant, postpartum, or have symptoms, ask your doctor before changing your training.";
