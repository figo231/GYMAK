import {bootWithOta} from "./lib/update/otaBootstrap";
import { installA11yEnhance } from "./lib/a11yEnhance";
import { installGlobalErrorBuffer } from "./lib/crashReporting";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/pro.css";
import "./styles/athletic.css";
import "./styles/reorganization.css";
import "./styles/identity.css";
import "./styles/gx-system.css";
import "./styles/gx-screens.css";

document.documentElement.classList.add("pro-ui");
// One identity: the new look, orange only. Old look files stay in the repo as a rollback copy,
// but nothing in the app lets a user switch to them (no ?ui= or ?accent= switches).
document.documentElement.classList.add("ath");
document.documentElement.setAttribute("data-accent", "ember");
try {
  // Dark by default; only an explicit saved light choice gives light. Never follows the device.
  document.documentElement.setAttribute("data-theme", localStorage.getItem("gymak_theme_pref") === "light" ? "light" : "dark");
} catch { document.documentElement.setAttribute("data-theme", "dark"); }

import("./lib/push/pushService").then((m) => m.initBroadcastPush()).catch(() => {});

installA11yEnhance();
installGlobalErrorBuffer();
function renderApp(){ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);}
bootWithOta({render:renderApp,activate:async canCommit=>{const m=await import("./lib/update/otaUpdateStrategy");return m.activateOtaBeforeRender(canCommit);}});

import("./lib/content/remoteContent").then((m) => m.refreshRemoteContent()).catch(() => {});
