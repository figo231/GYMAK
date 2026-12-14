import { useEffect, useRef, useState } from "react";
import { fmtClock, remaining, getRestSettings, getRestSound, setRestSound, adjustEnd } from "../lib/rest/restTimer";
import { tx } from "../lib/i18n/tx";
import { useWakeLock } from "../hooks/useWakeLock";

function beep() {
  if (!getRestSound()) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      const ctx = new Ctx();
      [0, 0.25, 0.5].forEach((d) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.value = 880; g.gain.value = 0.15;
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.15);
      });
    }
  } catch { /* sound is optional */ }
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch { /* optional */ }
}

async function notifyIfHidden() {
  try {
    if (typeof document === "undefined" || !document.hidden) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const title = tx("الراحة خلصت، كمّل المجموعة الجاية 💪");
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg?.showNotification) await reg.showNotification(title, { icon: "/icon-192.png", tag: "gymak-rest" });
  } catch { /* optional */ }
}

export default function RestTimer() {
  const [endAt, setEndAt] = useState(0);
  const [left, setLeft] = useState(0);
  const [total, setTotal] = useState(90);
  const done = useRef(false);
  const [sound, setSound] = useState(() => getRestSound());

  useEffect(() => {
    function onStart(e) {
      const sec = e.detail?.sec || getRestSettings().sec;
      done.current = false;
      setTotal(sec);
      setEndAt(Date.now() + sec * 1000);
      setLeft(sec);
    }
    window.addEventListener("gymak-rest-start", onStart);
    return () => window.removeEventListener("gymak-rest-start", onStart);
  }, []);

  useWakeLock(endAt > 0);

  // The panel is fixed above the bottom nav, so it would sit on top of the log
  // button and the "saved" confirmation. Publish its height and let the page
  // reserve that much room while it is open.
  const panelRef = useRef(null);
  useEffect(() => {
    const root = document.documentElement;
    if (!endAt) {
      root.classList.remove("rest-open");
      root.style.removeProperty("--rest-h");
      return undefined;
    }
    root.classList.add("rest-open");
    const el = panelRef.current;
    const apply = () => {
      const h = el ? Math.round(el.getBoundingClientRect().height) : 0;
      if (h > 0) root.style.setProperty("--rest-h", h + "px");
    };
    apply();
    let ro;
    if (el && typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(apply); ro.observe(el); }
    return () => { ro?.disconnect(); root.classList.remove("rest-open"); root.style.removeProperty("--rest-h"); };
  }, [endAt]);

  useEffect(() => {
    if (!endAt) return undefined;
    const tick = () => {
      const r = remaining(endAt);
      setLeft(r);
      if (r <= 0 && !done.current) {
        done.current = true;
        beep();
        notifyIfHidden();
        setTimeout(() => setEndAt(0), 4000);
      }
    };
    const id = setInterval(tick, 250);
    // Background tabs throttle timers; the end time is absolute, so re-check as soon as the app is visible again.
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [endAt]);

  if (!endAt) return null;
  const chip = { background: "none", border: "1px solid rgba(217,184,99,.45)", color: "#f6efdc", borderRadius: 10, padding: "4px 10px", minHeight: 36, minWidth: 44, fontWeight: 700, fontSize: 13, cursor: "pointer" };
  const finished = left <= 0;
  const pct = Math.min(100, Math.max(0, ((total - left) / total) * 100));
  // A slim strip, not a panel: one row that never covers the set the user just
  // saved. The quick-rest choices live in the sheet that starts the timer.
  return (
    <div ref={panelRef} role="status" aria-live="polite" style={{
      position: "fixed", insetInline: 12, bottom: "calc(84px + env(safe-area-inset-bottom, 0px))", zIndex: 60,
      background: "rgba(20,18,12,.94)", color: "#f6efdc", border: "1px solid rgba(217,184,99,.3)", borderRadius: 12, padding: "6px 10px",
      display: "flex", alignItems: "center", gap: 8, backdropFilter: "blur(12px)", boxShadow: "0 6px 22px rgba(0,0,0,.4)",
    }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, opacity: 0.75 }}>{finished ? tx("الراحة خلصت") : tx("وقت الراحة")}</span>
        <b style={{ fontSize: 18, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "#e3c06a" }}>{fmtClock(left)}</b>
        <span aria-hidden="true" style={{ flex: 1, minWidth: 20, height: 3, borderRadius: 3, background: "rgba(255,255,255,.12)", overflow: "hidden" }}>
          <i style={{ display: "block", width: `${pct}%`, height: "100%", background: "#e3c06a", transition: "width .25s linear" }} />
        </span>
      </div>
      {!finished && (
        <>
          <button type="button" aria-label={tx("قلّل 15 ثانية")} onClick={() => { const n = adjustEnd(endAt, -15); setTotal((t) => Math.max(5, t - Math.round((endAt - n) / 1000))); setEndAt(n); }} style={chip}><bdi dir="ltr">−15</bdi></button>
          <button type="button" aria-label={tx("زوّد 15 ثانية")} onClick={() => { const n = endAt + 15000; setEndAt(n); setTotal((t) => t + 15); }} style={chip}><bdi dir="ltr">+15</bdi></button>
        </>
      )}
      <button type="button" aria-label={sound ? tx("اكتم صوت المنبه") : tx("شغّل صوت المنبه")} aria-pressed={sound} onClick={() => { const n = !sound; setRestSound(n); setSound(n); }} style={{ ...chip, opacity: sound ? 1 : 0.55 }}>{sound ? "🔊" : "🔇"}</button>
      <button type="button" onClick={() => setEndAt(0)} style={chip}>{finished ? tx("تمام") : tx("تخطي")}</button>
    </div>
  );
}
