import {bootWithOta} from "./lib/update/otaBootstrap";
import { installShortcutLaunch } from "./lib/native/shortcutLaunch";
import { installHomeWidget } from "./lib/native/homeWidget";
import { router } from "./router";
import { installA11yEnhance } from "./lib/a11yEnhance";
import { installNativeValidationMessages } from "./lib/i18n/nativeValidation";
import { loadDict } from "./lib/i18n/tx";
import { installGlobalErrorBuffer } from "./lib/crashReporting";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/pro.css";
import "./styles/athletic.css";
import "./styles/reorganization.css";
import "./styles/identity.css";
import "./styles/legibility.css";
import "./styles/desktop.css";
import "./styles/polish.css";

document.documentElement.classList.add("pro-ui");
// Volt (athletic) look. Opt in/out with ?ui=ath or ?ui=classic; the choice is remembered on this device.
try {
  const q = new URLSearchParams(window.location.search).get("ui");
  if (q === "ath" || q === "classic") localStorage.setItem("gymak_ui", q);
  const a = new URLSearchParams(window.location.search).get("accent");
  if (["volt","ember","blue","red","purple","gold","teal"].includes(a)) localStorage.setItem("gymak_accent", a);
  if (localStorage.getItem("gymak_ui") !== "classic") document.documentElement.classList.add("ath");
  const acc = localStorage.getItem("gymak_accent") || "ember";
  if (["ember","blue","red","purple","gold","teal"].includes(acc)) document.documentElement.setAttribute("data-accent", acc);
} catch { /* storage unavailable: keep the classic look */ }

import("./lib/push/pushService").then((m) => m.initBroadcastPush()).catch(() => {});

installA11yEnhance();
// Every form's built-in validation speaks Arabic instead of the browser default.
installNativeValidationMessages();
// Launcher long-press shortcuts (native only): route the screen the tap asked for.
installShortcutLaunch({ navigate: (to) => router.navigate(to) });
// Home-screen widget (native only): push today's numbers, stamped with the time.
installHomeWidget();
installGlobalErrorBuffer();
function renderApp(){ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);}
// The English dictionary is its own chunk (see lib/i18n/tx.js). Start it with
// the boot rather than after it, and hold the first render until it settles, so
// an English account never paints Arabic first and an Arabic account never
// downloads it. The race is only a safety valve against a chunk fetch that hangs.
const dictReady = Promise.race([loadDict(), new Promise((r) => setTimeout(r, 2000))]);
bootWithOta({render:()=>{dictReady.then(renderApp);},activate:async canCommit=>{const m=await import("./lib/update/otaUpdateStrategy");return m.activateOtaBeforeRender(canCommit);}});

import("./lib/content/remoteContent").then((m) => m.refreshRemoteContent()).catch(() => {});
