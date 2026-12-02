import { useEffect, useRef, useState } from "react";
import { fmtClock, remaining, getRestSettings, getRestSound, setRestSound, adjustEnd, QUICK_REST } from "../lib/rest/restTimer";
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
  const chip = { background: "none", border: "1px solid rgba(217,184,99,.5)", color: "#f6efdc", borderRadius: 10, padding: "6px 10px", minHeight: 44, minWidth: 44, fontWeight: 700, cursor: "pointer" };
  const finished = left <= 0;
  const pct = Math.min(100, Math.max(0, ((total - left) / total) * 100));
  return (
    <div role="status" aria-live="polite" style={{
      position: "fixed", insetInline: 12, bottom: "calc(84px + env(safe-area-inset-bottom, 0px))", zIndex: 60,
      background: "rgba(20,18,12,.96)", color: "#f6efdc", border: "1px solid rgba(217,184,99,.35)", borderRadius: 16, padding: "10px 14px",
      display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, backdropFilter: "blur(12px)", boxShadow: "0 8px 30px rgba(0,0,0,.45)",
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, opacity: 0.75 }}>{finished ? tx("الراحة خلصت، كمّل المجموعة الجاية 💪") : tx("وقت الراحة")}</div>
        <div style={{ fontSize: 24, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "#e3c06a" }}>{fmtClock(left)}</div>
        <div style={{ height: 4, borderRadius: 4, background: "rgba(255,255,255,.1)", marginTop: 4 }}>
          <div style={{ width: `${pct}%`, height: "100%", borderRadius: 4, background: "#e3c06a", transition: "width .25s linear" }} />
        </div>
      </div>
      {!finished && (
        <>
          <button type="button" aria-label={tx("قلّل 15 ثانية")} onClick={() => { const n = adjustEnd(endAt, -15); setTotal((t) => Math.max(5, t - Math.round((endAt - n) / 1000))); setEndAt(n); }} style={chip}><bdi dir="ltr">−15</bdi></button>
          <button type="button" aria-label={tx("زوّد 15 ثانية")} onClick={() => { const n = endAt + 15000; setEndAt(n); setTotal((t) => t + 15); }} style={chip}><bdi dir="ltr">+15</bdi></button>
        </>
      )}
      <button type="button" aria-label={sound ? tx("اكتم صوت المنبه") : tx("شغّل صوت المنبه")} aria-pressed={sound} onClick={() => { const n = !sound; setRestSound(n); setSound(n); }} style={{ ...chip, opacity: sound ? 1 : 0.55 }}>{sound ? "🔊" : "🔇"}</button>
      <button type="button" onClick={() => setEndAt(0)} style={chip}>{finished ? tx("تمام") : tx("تخطي")}</button>
      {!finished && (
        <div role="group" aria-label={tx("مدة الراحة")} style={{ flexBasis: "100%", display: "flex", gap: 6, marginTop: 2 }}>
          {QUICK_REST.map((q) => (
            <button type="button" key={q} aria-pressed={total === q} onClick={() => { done.current = false; setTotal(q); setEndAt(Date.now() + q * 1000); setLeft(q); }} style={{ ...chip, flex: 1, padding: "4px 0", fontSize: 12, background: total === q ? "rgba(227,192,106,.2)" : "none" }}>{fmtClock(q)}</button>
          ))}
        </div>
      )}
    </div>
  );
}
