// Dev-only harness: renders the real Splash and the real Dashboard (no login wall)
// with sample local data, so the design can be screenshotted. Not part of the app build.
import React from "react";
import ReactDOM from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/global.css";
import "../../src/styles/pro.css";
import "../../src/styles/athletic.css";
import "../../src/styles/reorganization.css";
import "../../src/styles/identity.css";
import { ThemeProvider } from "../../src/hooks/useTheme";
import { I18nProvider } from "../../src/hooks/useI18n";
import { ToastProvider } from "../../src/hooks/useToast";
import { DialogProvider } from "../../src/hooks/useDialog";
import Store from "../../src/lib/store/gymakStore";
import Dashboard from "../../src/pages/Dashboard/Dashboard";
import Profile from "../../src/pages/Profile/Profile";
import { AuthProvider } from "../../src/hooks/useAuth";
import SplashScreen from "../../src/components/SplashScreen";
import { setAthleteDefaults } from "../../src/components/brand/Athlete";
import Programs from "../../src/pages/Programs/Programs";
import BottomNav from "../../src/components/layout/BottomNav";
import FirstRunSetup from "../../src/components/FirstRunSetup";
import Onboarding from "../../src/components/Onboarding";
import { FIRST_RUN_SLIDES } from "../../src/components/onboardingSlides";
import { FIRST_RUN_SLIDES_EN } from "../../src/components/onboardingSlidesEn";
import { saveStarterSetup } from "../../src/lib/starterProgramDraft";
import { useEffect } from "react";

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
const frStep = q.get("step") || "goal";
const owner = "preview-owner";
try {
  if (data === "full") {
    Store.setProfileName("كريم");
    Store.setHeight(178);
    Store.setGoalWeight(76);
    const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
    [82.4, 81.9, 81.6, 81.1, 80.8, 80.5, 80.1].forEach((w, i) => Store.saveWeight(w, i === 6 ? 17.5 : null, d(6 - i)));
  }
} catch (e) { console.warn(e); }

// Day-two card: a finished setup from yesterday and no workout yet.
if (q.get("nudge")) {
  try {
    localStorage.setItem("gymak_local_data_owner_v1", owner);
    saveStarterSetup(owner, { answers: { goal: "bulk", weight: "80", level: "beginner" }, step: 2, status: "done", programId: "full-body" }, localStorage, "male");
    const raw = JSON.parse(localStorage.getItem("gymak_starter_setup_v1:" + owner));
    raw.updatedAt = Date.now() - 26 * 3600 * 1000;
    localStorage.setItem("gymak_starter_setup_v1:" + owner, JSON.stringify(raw));
    Store.applyProgram("full-body");
  } catch (e) { console.warn(e); }
}

// Screenshot driver: walks the real screen to the step being captured.
function AutoDrive({ step }) {
  useEffect(() => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (sel) => { const n = document.querySelector(sel); if (n) n.dispatchEvent(new MouseEvent("click", { bubbles: true })); return !!n; };
    const type = (sel, value) => {
      const input = document.querySelector(sel);
      if (!input) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    };
    (async () => {
      await wait(250);
      if (step === "goal") return;
      click('[data-testid="first-run-goal"] .fr-choice');
      await wait(200);
      type('input[type="number"]', "78");
      await wait(120);
      if (step === "weight") return;
      const next = [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "التالي");
      next && next.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await wait(200);
      if (step === "level") return;
      click('[data-testid="first-run-level"] .fr-choice');
    })();
  }, [step]);
  return null;
}

function TourDrive({ slide }) {
  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i >= Number(slide || 0)) { clearInterval(timer); return; }
      const next = [...document.querySelectorAll("button")].find((b) => /التالي/.test(b.textContent || ""));
      if (next) next.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      i += 1;
    }, 350);
    return () => clearInterval(timer);
  }, [slide]);
  return null;
}

function SettingsDrive() {
  useEffect(() => {
    const t = setInterval(() => {
      const btn = [...document.querySelectorAll("button, [role=tab]")].find((b) => (b.textContent || "").trim() === "الإعدادات");
      if (btn) {
        btn.click();
        clearInterval(t);
        setTimeout(() => {
          const row = [...document.querySelectorAll("a, button, div")].find((n) => (n.textContent || "").trim().startsWith("شاهد الشرح"));
          if (row) row.scrollIntoView({ block: "center" });
        }, 600);
      }
    }, 300);
    return () => clearInterval(t);
  }, []);
  return null;
}

function Frame() {
  return (
    <ThemeProvider><I18nProvider><ToastProvider><DialogProvider>
      <MemoryRouter initialEntries={[screen === "programs" ? "/programs" : screen === "settings" ? "/profile" : "/"]}>
        <div className="app">{screen === "programs" ? <Programs /> : screen === "settings" ? <AuthProvider><Profile /><SettingsDrive /></AuthProvider> : <Dashboard />}</div>
        <BottomNav />
      </MemoryRouter>
    </DialogProvider></ToastProvider></I18nProvider></ThemeProvider>
  );
}
// preview only: surface a render crash in the DOM so a headless screenshot shows it
window.addEventListener("error", (e) => {
  const d = document.createElement("pre");
  d.setAttribute("data-preview-error", "1");
  d.style.cssText = "color:#b00;background:#fff;font:12px monospace;white-space:pre-wrap;padding:8px";
  d.textContent = "PREVIEW ERROR: " + (e.message || e.error) + "\n" + ((e.error && e.error.stack) || "");
  document.body.appendChild(d);
});
const root = ReactDOM.createRoot(document.getElementById("root"));
if (screen === "splash") root.render(<ThemeProvider><SplashScreen /></ThemeProvider>);
else if (screen === "firstrun") root.render(<ThemeProvider><I18nProvider><FirstRunSetup owner={owner} onDone={() => {}} /><AutoDrive step={frStep} /></I18nProvider></ThemeProvider>);
else if (screen === "tour") root.render(<ThemeProvider><I18nProvider><Onboarding onFinish={() => {}} slides={FIRST_RUN_SLIDES} slidesEn={FIRST_RUN_SLIDES_EN} label="جولة سريعة" /><TourDrive slide={q.get("slide") || "0"} /></I18nProvider></ThemeProvider>);
else root.render(<Frame />);

// preview only: make the sample hero text match the muscle shown
const T = { legs: ["تمرين رجل", "سكوات بالبار"], shoulders: ["تمرين أكتاف", "رفرفة جانبي"], arms: ["تمرين ذراع", "بايسبس بالدمبل"], core: ["تمرين بطن", "بلانك"], chest: ["تمرين صدر", "بنش برس"], back: ["تمرين ظهر", "سحب أمامي"] }[q.get("fig")];
if (T) new MutationObserver(() => {
  const t = document.querySelector(".gx-hero .hero-title"), s = document.querySelector(".gx-hero .hero-sub");
  if (t && t.textContent !== T[0]) t.textContent = T[0];
  if (s && !s.textContent.includes(T[1])) s.textContent = "4 تمارين مقترحة. الأول: " + T[1];
}).observe(document.body, { childList: true, subtree: true, characterData: true });
// preview only: load lazy images eagerly so headless screenshots show every thumbnail
new MutationObserver(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.removeAttribute("loading"))).observe(document.documentElement, { childList: true, subtree: true });
