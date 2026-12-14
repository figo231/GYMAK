import { getLang } from "./lang";

/* The browser's own validation bubble is English and styled by the OS, which is
   the one place an Arabic app suddenly speaks another language. Forms that
   already validate in-app (the meal-plan wizard) opt out with noValidate; every
   other form keeps its `required`/`min`/`max` attributes, and this makes the
   bubble Arabic instead of English. Nothing about the validation rules changes.
   Messages are cleared on input so a corrected field validates normally again. */

const AR = {
  valueMissing: "املا الخانة دي.",
  typeMismatch: "الصيغة مش صح.",
  patternMismatch: "الصيغة مش مطابقة.",
  tooShort: "النص أقصر من المسموح.",
  tooLong: "النص أطول من المسموح.",
  rangeUnderflow: "الرقم أقل من الحد المسموح.",
  rangeOverflow: "الرقم أكبر من الحد المسموح.",
  stepMismatch: "اختار قيمة من الخطوات المسموحة.",
  badInput: "اكتب رقم صحيح.",
  customError: "راجع الخانة دي.",
};
const EN = {
  valueMissing: "Fill in this field.",
  typeMismatch: "That format is not valid.",
  patternMismatch: "That format is not valid.",
  tooShort: "Too short.",
  tooLong: "Too long.",
  rangeUnderflow: "Below the allowed value.",
  rangeOverflow: "Above the allowed value.",
  stepMismatch: "Pick one of the allowed steps.",
  badInput: "Enter a valid number.",
  customError: "Check this field.",
};

function messageFor(input) {
  const table = getLang() === "en" ? EN : AR;
  const v = input.validity;
  if (!v) return table.customError;
  for (const key of ["valueMissing", "typeMismatch", "patternMismatch", "tooShort", "tooLong", "rangeUnderflow", "rangeOverflow", "stepMismatch", "badInput"]) {
    if (v[key]) return table[key];
  }
  return table.customError;
}

export function installNativeValidationMessages(doc = document) {
  if (!doc || doc.__gymakNativeValidation) return;
  doc.__gymakNativeValidation = true;
  doc.addEventListener(
    "invalid",
    (e) => {
      const el = e.target;
      if (!el || typeof el.setCustomValidity !== "function") return;
      // Only replace the browser's text; a field with its own custom message
      // keeps it.
      if (el.validity?.customError && el.dataset.gymakMessage === "1") return;
      el.setCustomValidity(messageFor(el));
      el.dataset.gymakMessage = "1";
    },
    true
  );
  const clear = (e) => {
    const el = e.target;
    if (!el || el.dataset?.gymakMessage !== "1") return;
    el.setCustomValidity("");
    delete el.dataset.gymakMessage;
  };
  doc.addEventListener("input", clear, true);
  doc.addEventListener("change", clear, true);
}
