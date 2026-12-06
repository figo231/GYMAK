import { buildMonthly } from "../stats/monthly";
import { drawMonthlyCard } from "./monthlyCard";
import { canvasToBlob } from "./shareCard";
/* Builds the 30 day report image from the real store and gets it onto the device:
   the share sheet where the phone supports sharing files, a download otherwise. */
export async function buildMonthlyReportPng(store, { unit, makeCanvas } = {}) {
  const data = buildMonthly(store);
  if (data.empty) return { ok: false, reason: "empty", data };
  const canvas = makeCanvas ? makeCanvas() : document.createElement("canvas");
  drawMonthlyCard(canvas, data, { unit });
  const blob = await canvasToBlob(canvas);
  return { ok: true, blob, data };
}

export async function saveMonthlyReport(store, { unit, filename = "gymak-month.png", makeCanvas } = {}) {
  const built = await buildMonthlyReportPng(store, { unit, makeCanvas });
  if (!built.ok) return built;
  const file = new File([built.blob], filename, { type: "image/png" });
  try {
    if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      return { ...built, shared: true };
    }
  } catch (e) {
    if (e && e.name === "AbortError") return { ...built, canceled: true };
  }
  const url = URL.createObjectURL(built.blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch { /* already gone */ } }, 4000);
  return { ...built, saved: true };
}
