// Dev-only harness: renders real app screens (no login wall) with sample local
// data, so the design can be screenshotted before/after a change.
// Not part of the app build.
//
// URL params:
//   screen=home|programs|splash|exercises|food|stats|profile|history|
//          achievements|measurements|strength|mealplan|rest|science|whatsnew
//   data=full|empty      (full seeds a profile + weight history)
//   theme=dark|light
//   lang=en
//   fig=legs|chest|...   (hero muscle, home only)
import React from "react";
import ReactDOM from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/global.css";
import "../../src/styles/pro.css";
import "../../src/styles/athletic.css";
import "../../src/styles/reorganization.css";
import "../../src/styles/identity.css";
import "../../src/styles/legibility.css";
import "../../src/styles/polish.css";
import { ThemeProvider } from "../../src/hooks/useTheme";
import { I18nProvider } from "../../src/hooks/useI18n";
import { ToastProvider } from "../../src/hooks/useToast";
import { DialogProvider } from "../../src/hooks/useDialog";
import Store from "../../src/lib/store/gymakStore";
import Dashboard from "../../src/pages/Dashboard/Dashboard";
import SplashScreen from "../../src/components/SplashScreen";
import { setAthleteDefaults } from "../../src/components/brand/Athlete";
import Programs from "../../src/pages/Programs/Programs";
import Exercises from "../../src/pages/Exercises/Exercises";
import Food from "../../src/pages/Food/Food";
import Stats from "../../src/pages/Stats/Stats";
import Profile from "../../src/pages/Profile/Profile";
import History from "../../src/pages/History/History";
import Achievements from "../../src/pages/Achievements/Achievements";
import Measurements from "../../src/pages/Measurements/Measurements";
import Strength from "../../src/pages/Stats/Strength";
import MealPlan from "../../src/pages/Food/MealPlan";
import RestDay from "../../src/pages/Rest/RestDay";
import ScienceLibrary from "../../src/pages/Science/ScienceLibrary";
import WhatsNew from "../../src/pages/WhatsNew/WhatsNew";
import WeightLogSheet from "../../src/pages/Dashboard/WeightLogSheet";
import BottomNav from "../../src/components/layout/BottomNav";

const q = new URLSearchParams(location.search);
const html = document.documentElement;
html.classList.add("pro-ui", "ath");
html.setAttribute("data-accent", "ember");
if (q.get("fig")) window.__gxFigure = q.get("fig");
if (q.get("theme")) html.setAttribute("data-theme", q.get("theme"));
if (q.get("lang") === "en") localStorage.setItem("gymak_lang", "en");
if (q.get("theme")) localStorage.setItem("gymak_theme_pref", q.get("theme"));
setAthleteDefaults({ ...(q.get("pose") ? { pose: q.get("pose") } : {}), ...(q.get("view") ? { view: q.get("view") } : {}), ...(q.get("focus") ? { focus: q.get("focus") } : {}) });
const screen = q.get("screen") || "home";
const data = q.get("data") || "full";

const SCREENS = {
  home: ["/", Dashboard],
  programs: ["/programs", Programs],
  exercises: ["/exercises", Exercises],
  food: ["/food", Food],
  stats: ["/stats", Stats],
  profile: ["/profile", Profile],
  history: ["/history", History],
  achievements: ["/achievements", Achievements],
  measurements: ["/measurements", Measurements],
  strength: ["/strength", Strength],
  mealplan: ["/meal-plan", MealPlan],
  rest: ["/rest", RestDay],
  science: ["/science", ScienceLibrary],
  whatsnew: ["/whats-new", WhatsNew],
};

try {
  if (data === "full") {
    Store.setProfileName("كريم");
    Store.setHeight(178);
    Store.setGoalWeight(76);
    const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
    [82.4, 81.9, 81.6, 81.1, 80.8, 80.5, 80.1].forEach((w, i) => Store.saveWeight(w, i === 6 ? 17.5 : null, d(6 - i)));
  }
} catch (e) { console.warn(e); }

const [route, Page] = SCREENS[screen] || SCREENS.home;

// screen=sheet renders the real bottom sheet and a real toast on top of the
// dashboard, so the sheet/toast styling can be screenshotted.
function SheetFrame() {
  return (
    <ThemeProvider><I18nProvider><ToastProvider><DialogProvider>
      <MemoryRouter initialEntries={["/"]}>
        <div className="app"><Dashboard /></div>
        <BottomNav />
        <WeightLogSheet initialWeight="80.1" lastBodyFat="17.5" unitLabel="كجم" onClose={() => {}} onSave={() => null} />
        <div className="toast-stack"><div className="toast">اتسجّل الوزن</div></div>
      </MemoryRouter>
    </DialogProvider></ToastProvider></I18nProvider></ThemeProvider>
  );
}

function Frame() {
  return (
    <ThemeProvider><I18nProvider><ToastProvider><DialogProvider>
      <MemoryRouter initialEntries={[route]}>
        <div className="app"><Page /></div>
        <BottomNav />
      </MemoryRouter>
    </DialogProvider></ToastProvider></I18nProvider></ThemeProvider>
  );
}
ReactDOM.createRoot(document.getElementById("root")).render(
  screen === "splash" ? <ThemeProvider><SplashScreen /></ThemeProvider>
  : screen === "sheet" ? <SheetFrame />
  : <Frame />
);

// preview only: make the sample hero text match the muscle shown
const T = { legs: ["تمرين رجل", "سكوات بالبار"], shoulders: ["تمرين أكتاف", "رفرفة جانبي"], arms: ["تمرين ذراع", "بايسبس بالدمبل"], core: ["تمرين بطن", "بلانك"], chest: ["تمرين صدر", "بنش برس"], back: ["تمرين ظهر", "سحب أمامي"] }[q.get("fig")];
if (T) new MutationObserver(() => {
  const t = document.querySelector(".gx-hero .hero-title"), s = document.querySelector(".gx-hero .hero-sub");
  if (t && t.textContent !== T[0]) t.textContent = T[0];
  if (s && !s.textContent.includes(T[1])) s.textContent = "4 تمارين مقترحة. الأول: " + T[1];
}).observe(document.body, { childList: true, subtree: true, characterData: true });
// preview only: load lazy images eagerly so headless screenshots show every thumbnail
new MutationObserver(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.removeAttribute("loading"))).observe(document.documentElement, { childList: true, subtree: true });
