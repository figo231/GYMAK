import { tx } from "./lib/i18n/tx";
import NativeOtaPrompt from './components/NativeOtaPrompt';
import PrivateAgePrompt from './components/PrivateAgePrompt';
import NativeReminderLifecycle from "./components/NativeReminderLifecycle";
import AnnouncementNotice from "./components/AnnouncementNotice";
import NotificationAsk from "./components/NotificationAsk";
import FirstRunFlow from "./components/FirstRunFlow";
import StorageFullNotice from "./components/StorageFullNotice";
import ForegroundPushBanner from "./components/ForegroundPushBanner";
import ChatPushRouter from "./components/ChatPushRouter";
import Store from "./lib/store/gymakStore";
import { autoSnapshotIfDue } from "./lib/backup";
import { initializeOta } from "./lib/update/otaUpdateStrategy";
import { Suspense, useEffect, useState } from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";
import { I18nProvider } from "./hooks/useI18n";
import { ToastProvider } from "./hooks/useToast";
import { DialogProvider } from "./hooks/useDialog";
import { AuthProvider } from "./hooks/useAuth";
import { ThemeProvider } from "./hooks/useTheme";
import ErrorBoundary from "./components/ErrorBoundary";
import SplashScreen from "./components/SplashScreen";
import Onboarding from "./components/Onboarding";
import { WELCOME_SLIDES } from "./components/onboardingSlides";
import { WELCOME_SLIDES_EN } from "./components/onboardingSlidesEn";
import PWAUpdatePrompt from "./components/PWAUpdatePrompt";
import CompleteIdentityPrompt from "./components/CompleteIdentityPrompt";
import ApkUpdateSheet from "./components/ApkUpdateSheet";
import RestTimer from "./components/RestTimer";
import LockScreen from "./components/LockScreen";
import Celebration from "./components/Celebration";
import { isLockEnabled, shouldRelock } from "./lib/appLock";

const ONBOARD_KEY = "gymak_onboarded_v1";
// Pages that exist for people without an account. The first-run tour belongs to
// the signed-in app, so it must not cover a public promo page.
const PUBLIC_PROMO_PATHS = ["/library", "/updates", "/preview"];

function RouteFallback() {
  // Lightweight, matches the glass aesthetic — shown only during lazy chunk loads.
  return (
    <div className="app" aria-busy="true" aria-label={tx("جاري التحميل")}>
      <div className="sk sk-head" />
      <div className="sk sk-card" style={{ height: 120 }} />
      <div className="sk sk-card" style={{ height: 150 }} />
      <div className="sk-row"><div className="sk sk-card" style={{ height: 90 }} /><div className="sk sk-card" style={{ height: 90 }} /><div className="sk sk-card" style={{ height: 90 }} /></div>
    </div>
  );
}

export default function App() {
  // Read once, before the router (and therefore Store.load()) ever runs, so
  // we can tell a genuinely brand-new install apart from an existing user
  // who simply hasn't seen the (new) onboarding flag yet. Existing local
  // users must never be walled behind onboarding/login — see ProtectedRoute.
  const [isNewInstall] = useState(() => !localStorage.getItem("gymak_state_v1"));
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem(ONBOARD_KEY) === "1" || !isNewInstall);
  const [showSplash, setShowSplash] = useState(true);
  const [locked, setLocked] = useState(() => isLockEnabled());

  useEffect(() => { initializeOta().catch(()=>{}); }, []);

  useEffect(() => {
    let hiddenAt = 0;
    const onVis = () => {

      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (isLockEnabled() && shouldRelock(hiddenAt)) setLocked(true);
      hiddenAt = 0;
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { autoSnapshotIfDue(); }, 8000);
    const onHide = () => { if (document.hidden) autoSnapshotIfDue(); };
    document.addEventListener("visibilitychange", onHide);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", onHide); };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  function finishOnboarding() {
    localStorage.setItem(ONBOARD_KEY, "1");
    setOnboarded(true);
    // Brand-new installs land on the login/register flow after onboarding;
    // existing guest data is preserved behind the mandatory account/import gate.
    if (isNewInstall) {
      router.navigate("/auth/login");
    }
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <I18nProvider>
          <PWAUpdatePrompt />
          <ApkUpdateSheet />
          <NativeOtaPrompt />
          <ToastProvider>
            <DialogProvider>
              <AuthProvider>
                <NativeReminderLifecycle />
                <Suspense fallback={<RouteFallback />}>
                  <RouterProvider router={router} />
                </Suspense>
                {!showSplash && !locked && onboarded && <ForegroundPushBanner />}
                {!showSplash && !locked && onboarded && <ChatPushRouter />}
                {!showSplash && !locked && onboarded && <><CompleteIdentityPrompt key={"identity"} /><PrivateAgePrompt key={"private-age"}/></>}
                {!showSplash && !locked && onboarded && <AnnouncementNotice />}
                {!showSplash && !locked && onboarded && <NotificationAsk />}
                {!showSplash && !locked && onboarded && <FirstRunFlow />}
                <StorageFullNotice />
                <RestTimer />
                <Celebration />
                {showSplash && <SplashScreen />}
                {locked && <LockScreen onUnlock={() => setLocked(false)} />}
                {!showSplash && !locked && !onboarded && !PUBLIC_PROMO_PATHS.includes(window.location.pathname.replace(/\/$/, "")) && <Onboarding onFinish={finishOnboarding} slides={WELCOME_SLIDES} slidesEn={WELCOME_SLIDES_EN} label="أهلًا بيك في GYMAK" />}
              </AuthProvider>
            </DialogProvider>
          </ToastProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
