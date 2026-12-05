// Release 43: body-region view for the women's library.
// Regions are the existing muscle groups plus a glutes view. Fat loss cannot be aimed at an area
// (Vispute et al. 2011, https://pubmed.ncbi.nlm.nih.gov/21804427/), so the copy promises muscle work only.
export const isGluteExercise = (e) => e.muscle === "legs" && (e.muscleLabel === "مؤخرة" || e.secondary === "مؤخرة");
export const GLUTES_FILTER = { m: "glutes", color: "var(--muscle-legs)", ar: "أرداف", en: "Glutes" };
export const REGION_NOTE = {
  ar: "قوّي وشكّل عضلات المنطقة دي. حرق الدهون بيحصل في الجسم كله مش في مكان واحد، فاعتمدي على برنامج الجسم الكامل والأكل لخسارة الدهون.",
  en: "Strengthen and shape the muscles of this area. Fat loss happens across the whole body, not in one spot, so use full-body training and your calories for fat loss.",
};
