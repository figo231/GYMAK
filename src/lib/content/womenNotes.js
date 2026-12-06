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
];

export const WOMEN_NOTES_GATE_AR =
  "الكلام ده معلومات عامة، مش تشخيص ولا بديل عن دكتور. لو حامل أو بعد ولادة أو عندك أعراض، اسألي دكتورتك قبل ما تغيّري تمرينك.";
export const WOMEN_NOTES_GATE_EN =
  "This is general information, not a diagnosis and not a substitute for a doctor. If you are pregnant, postpartum, or have symptoms, ask your doctor before changing your training.";
