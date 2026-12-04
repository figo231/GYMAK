// Dev-only harness: renders the real Splash and the real Dashboard (no login wall)
// with sample local data, so the design can be screenshotted. Not part of the app build.
import React from "react";
import ReactDOM from "react-dom/client";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "../../src/hooks/useAuth";
import AuthShell from "../../src/pages/Auth/AuthShell";
import Login from "../../src/pages/Auth/Login";
import Register from "../../src/pages/Auth/Register";
import ForgotPassword from "../../src/pages/Auth/ForgotPassword";
import Onboarding from "../../src/components/Onboarding";
import "../../src/styles/global.css";
import "../../src/styles/pro.css";
import "../../src/styles/athletic.css";
import "../../src/styles/reorganization.css";
import "../../src/styles/identity.css";
import "../../src/styles/gx-system.css";
import "../../src/styles/gx-screens.css";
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
import Measurements from "../../src/pages/Measurements/Measurements";
import History from "../../src/pages/History/History";
const PAGES = { programs: [Programs, "/programs"], exercises: [Exercises, "/exercises"], food: [Food, "/food"], stats: [Stats, "/stats"], profile: [Profile, "/profile"], measurements: [Measurements, "/measurements"], history: [History, "/history"] };
import BottomNav from "../../src/components/layout/BottomNav";

const q = new URLSearchParams(location.search);
const html = document.documentElement;
html.classList.add("pro-ui", "ath");
html.setAttribute("data-theme", q.get("theme") === "light" ? "light" : "dark");
html.setAttribute("data-accent", "ember");
if (q.get("fig")) window.__gxFigure = q.get("fig");
if (q.get("theme")) html.setAttribute("data-theme", q.get("theme"));
if (q.get("open")) { localStorage.setItem("gymak_home_section_daily","open"); localStorage.setItem("gymak_home_section_insights","open"); }
if (q.get("lang") === "en") localStorage.setItem("gymak_lang", "en");
if (q.get("theme")) localStorage.setItem("gymak_theme_pref", q.get("theme"));
setAthleteDefaults({ ...(q.get("pose") ? { pose: q.get("pose") } : {}), ...(q.get("view") ? { view: q.get("view") } : {}), ...(q.get("focus") ? { focus: q.get("focus") } : {}) });
const screen = q.get("screen") || "home";
const data = q.get("data") || "full";
try {
  if (data === "full") {
    Store.setProfileName("كريم");
    Store.setHeight(178);
    Store.setGoalWeight(76);
    const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
    [82.4, 81.9, 81.6, 81.1, 80.8, 80.5, 80.1].forEach((w, i) => Store.saveWeight(w, i === 6 ? 17.5 : null, d(6 - i)));
  }
} catch (e) { console.warn(e); }

function Frame() {
  return (
    <ThemeProvider><I18nProvider><ToastProvider><DialogProvider>
      <MemoryRouter initialEntries={[PAGES[screen] ? PAGES[screen][1] : "/"]}>
        <div className="app">{PAGES[screen] ? React.createElement(PAGES[screen][0]) : <Dashboard />}</div>
        <BottomNav />
      </MemoryRouter>
    </DialogProvider></ToastProvider></I18nProvider></ThemeProvider>
  );
}
const AUTH = { login: "/auth/login", register: "/auth/register", forgot: "/auth/forgot-password" }[screen];
function AuthFrame() {
  return (<ThemeProvider><I18nProvider><ToastProvider><DialogProvider><AuthProvider>
    <MemoryRouter initialEntries={[AUTH]}><Routes><Route element={<AuthShell />}>
      <Route path="/auth/login" element={<Login />} /><Route path="/auth/register" element={<Register />} /><Route path="/auth/forgot-password" element={<ForgotPassword />} />
    </Route></Routes></MemoryRouter></AuthProvider></DialogProvider></ToastProvider></I18nProvider></ThemeProvider>);
}
ReactDOM.createRoot(document.getElementById("root")).render(AUTH ? <AuthFrame /> : screen === "onboarding" ? <ThemeProvider><I18nProvider><Onboarding onFinish={() => {}} /></I18nProvider></ThemeProvider> : screen === "splash" ? <ThemeProvider><SplashScreen /></ThemeProvider> : <Frame />);

// preview only: make the sample hero text match the muscle shown
const T = { legs: ["تمرين رجل", "سكوات بالبار"], shoulders: ["تمرين أكتاف", "رفرفة جانبي"], arms: ["تمرين ذراع", "بايسبس بالدمبل"], core: ["تمرين بطن", "بلانك"], chest: ["تمرين صدر", "بنش برس"], back: ["تمرين ظهر", "سحب أمامي"] }[q.get("fig")];
if (T) new MutationObserver(() => {
  const t = document.querySelector(".gx-hero .hero-title"), s = document.querySelector(".gx-hero .hero-sub");
  if (t && t.textContent !== T[0]) t.textContent = T[0];
  if (s && !s.textContent.includes(T[1])) s.textContent = "4 تمارين مقترحة. الأول: " + T[1];
}).observe(document.body, { childList: true, subtree: true, characterData: true });
// preview only: load lazy images eagerly so headless screenshots show every thumbnail
new MutationObserver(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.removeAttribute("loading"))).observe(document.documentElement, { childList: true, subtree: true });
