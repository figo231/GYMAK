// Display translation for inline Arabic source strings.
// The Arabic text itself is the dictionary key, so call sites stay readable
// and untranslated strings fall back to the Arabic source untouched.
//
// The English dictionaries are their own chunks now: loadDict() pulls them in
// with import() instead of them sitting in the first bundle every Arabic
// account downloads. main.jsx starts loadDict() with the boot and holds the
// first render until it settles, so an English account never paints Arabic
// first. Until the dictionary lands tx() returns the Arabic source, which is
// what "no dictionary yet" means.
import { getLang } from "./lang";

let DICT = null;
let pending = null;

/** Load the English dictionary once, and only for English. Resolves null otherwise. */
export function loadDict(lang = getLang()) {
  if (lang !== "en") return Promise.resolve(null);
  if (DICT) return Promise.resolve(DICT);
  if (!pending) {
    pending = Promise.all([import("./en"), import("./enExtra")])
      .then(([base, extra]) => (DICT = { ...base.EN, ...extra.EN_EXTRA }))
      .catch(() => {
        pending = null; // a failed fetch may be retried on the next boot
        return null;
      });
  }
  return pending;
}

export function dictLoaded() {
  return DICT !== null;
}

export function tx(ar, en) {
  if (ar == null) return ar;
  if (getLang() !== "en") return ar;
  if (DICT && DICT[ar]) return DICT[ar];
  // Call sites may pass their English inline as a second argument. That argument
  // used to be dropped silently, so a string the dictionary missed painted Arabic
  // in an English account even though the English was right there at the call site.
  return en == null ? ar : en;
}

/** One language read per render, for screens that draw many labels at once. */
export function makeT(lang) {
  const dict = lang === "en" ? DICT : null;
  return (s) => (dict && dict[s]) || s;
}

// Interpolated variant: txf("فاضل {0} يوم", [n]) -> "3 days left".
export function txf(ar, vars) {
  let s = tx(ar);
  if (vars) vars.forEach((v, i) => { s = s.split("{" + i + "}").join(String(v)); });
  return s;
}
