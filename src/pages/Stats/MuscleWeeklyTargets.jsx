import { tx } from "../../lib/i18n/tx";
import ScienceLink from "../../components/ScienceLink";

/* Weekly sets per muscle against the target the app's own programs use.
   The number comes from the science card schoenfeld-2017-volume, which the
   hypertrophy programs already cite for "10+ sets a week per muscle", so the
   map and the programs cannot disagree. */
export const WEEKLY_SET_TARGET = 10;

const ZONES = [
  ["chest", "صدر", "Chest"],
  ["back", "ظهر", "Back"],
  ["shoulders", "أكتاف", "Shoulders"],
  ["arms", "ذراعين", "Arms"],
  ["core", "بطن", "Core"],
  ["legs", "أرجل", "Legs"],
];

export function targetState(sets, target = WEEKLY_SET_TARGET) {
  if (!(sets > 0)) return "none";
  if (sets < target) return "under";
  if (sets <= target * 2) return "on";
  return "over";
}

export default function MuscleWeeklyTargets({ sets, en = false }) {
  const rows = ZONES.map(([key, ar, e]) => ({ key, label: en ? e : ar, sets: Math.round(sets?.[key] || 0) }));
  const any = rows.some((r) => r.sets > 0);
  return (
    <div>
      <div style={{ display: "grid", gap: 10 }}>
        {rows.map((r) => {
          const state = targetState(r.sets);
          const pct = Math.min(100, Math.round((r.sets / WEEKLY_SET_TARGET) * 100));
          const tone = state === "on" ? "var(--success)" : state === "under" ? "var(--warn-text)" : state === "over" ? "var(--accent-text)" : "var(--text-dim)";
          const note = state === "none" ? tx("مفيش مجموعات") : state === "under" ? tx("أقل من الهدف") : state === "on" ? tx("في الهدف") : tx("أكتر من ضعف الهدف");
          return (
            <div key={r.key}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontWeight: 700 }}>{r.label}</span>
                <span style={{ fontSize: 13, color: tone, fontWeight: 700 }} dir="ltr">
                  {r.sets} / {WEEKLY_SET_TARGET}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                <span aria-hidden="true" style={{ flex: 1, height: 6, borderRadius: 6, background: "rgba(var(--ink),.08)", overflow: "hidden" }}>
                  <i style={{ display: "block", width: pct + "%", height: "100%", background: tone, borderRadius: 6 }} />
                </span>
                <span style={{ fontSize: 13, color: tone, minWidth: 96, textAlign: "end" }}>{note}</span>
              </div>
            </div>
          );
        })}
      </div>
      <p style={{ fontSize: 13, lineHeight: 1.8, color: "var(--text-dim)", margin: "12px 0 0" }}>
        {tx("الهدف")} {WEEKLY_SET_TARGET} {tx("مجموعات أسبوعيًا للعضلة، وده الرقم اللي برامج التضخيم في التطبيق مبنية عليه.")}
      </p>
      <ScienceLink cardId="schoenfeld-2017-volume" />
      {!any && <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "6px 0 0" }}>{tx("لسه مفيش مجموعات مسجلة في آخر 7 أيام.")}</p>}
    </div>
  );
}
