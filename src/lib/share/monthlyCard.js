import { tx, txf } from "../i18n/tx";
import { monthlyHeadline, monthlyRows } from "../stats/monthly";
/* The 30 day report as one image, 1080x1350. Three directions, one palette
   (near-black stage, ember accent, cream type) and one 8px spacing scale.
   The logo is the real mark asset, passed in as a loaded Image. */
export const CARD_W = 1080, CARD_H = 1350;
const INK = "#0B0C0F", EMBER = "#FF6A1A", EMBER2 = "#F2540A", CREAM = "#F4F1EA";
const DIM = "rgba(244,241,234,.62)", FAINT = "rgba(244,241,234,.34)", LINE = "rgba(244,241,234,.12)";
const F = (w, s) => `${w} ${s}px Cairo, GymakSans, Tahoma, Arial, sans-serif`;
const S = 8;

function stage(ctx) {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, CARD_W, CARD_H);
  const glow = ctx.createRadialGradient(CARD_W / 2, 380, 40, CARD_W / 2, 380, 820);
  glow.addColorStop(0, "rgba(255,106,26,.20)"); glow.addColorStop(1, "rgba(255,106,26,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, CARD_W, CARD_H);
}
function text(ctx, str, x, y, { size = 28, weight = 600, color = CREAM, align = "right", dir = "rtl" } = {}) {
  ctx.font = F(weight, size); ctx.fillStyle = color; ctx.textAlign = align; ctx.direction = dir;
  ctx.fillText(str, x, y);
}
function logo(ctx, img, x, y, size) {
  if (img && img.width) { ctx.drawImage(img, x, y, size, size); return; }
  // Fallback keeps the layout honest if the asset ever fails to load.
  ctx.fillStyle = EMBER; ctx.fillRect(x, y, size, size);
}
const fmtDelta = (v) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v}`.replace("-", "−"));

/* Chart: thin line, three gridlines, min and max on the axis, gradient fill at low opacity.
   Right-hand axis labels because the card reads right to left. */
function chart(ctx, series, box, { grid = true, axis = true, fill = 0.12, lineWidth = 4, faint = false } = {}) {
  const pts = (series || []).filter((p) => Number.isFinite(p.weight));
  const { x, y, w, h } = box;
  if (pts.length < 2) {
    text(ctx, tx("محتاج قياسين على الأقل عشان يظهر الخط"), x + w / 2, y + h / 2, { size: 26, color: FAINT, align: "center" });
    return null;
  }
  const ws = pts.map((p) => p.weight);
  const min = Math.min(...ws), max = Math.max(...ws), span = max - min || 1;
  const pad = 6;
  const px = (i) => x + (w * i) / (pts.length - 1);
  const py = (v) => y + h - pad - ((v - min) / span) * (h - pad * 2);
  if (grid) {
    ctx.strokeStyle = faint ? "rgba(244,241,234,.07)" : LINE; ctx.lineWidth = 1;
    [0, 0.5, 1].forEach((t) => {
      const gy = Math.round(y + h - pad - t * (h - pad * 2)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
    });
  }
  if (axis) {
    text(ctx, String(max), x + w + S * 2, py(max) + S, { size: 22, color: FAINT, align: "left", dir: "ltr" });
    text(ctx, String(min), x + w + S * 2, py(min) + S, { size: 22, color: FAINT, align: "left", dir: "ltr" });
  }
  ctx.beginPath();
  pts.forEach((p, i) => { const cx = px(i), cy = py(p.weight); if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy); });
  ctx.strokeStyle = faint ? "rgba(255,106,26,.35)" : EMBER;
  ctx.lineWidth = lineWidth; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
  if (fill > 0) {
    ctx.lineTo(px(pts.length - 1), y + h); ctx.lineTo(x, y + h); ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, `rgba(255,106,26,${fill})`); g.addColorStop(1, "rgba(255,106,26,0)");
    ctx.fillStyle = g; ctx.fill();
  }
  if (!faint) {
    const lx = px(pts.length - 1), ly = py(pts[pts.length - 1].weight);
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(lx, ly, 6, 0, Math.PI * 2); ctx.fillStyle = EMBER; ctx.fill();
  }
  return { min, max, first: pts[0], last: pts[pts.length - 1] };
}

const period = (m) => {
  const ddmm = (iso) => String(iso || "").slice(8, 10) + "/" + String(iso || "").slice(5, 7);
  return `${ddmm(m.start)} - ${ddmm(new Date().toISOString().slice(0, 10))}`;
};

/* ---------- A: editorial, type-led ---------- */
export function drawMonthlyEditorial(canvas, m, { logo: img, unit = tx("كجم"), name = "" } = {}) {
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  stage(ctx);
  const M = S * 12; // 96

  logo(ctx, img, M, M, S * 7);
  text(ctx, "GYMAK", M + S * 10, M + S * 6, { size: 26, weight: 800, color: CREAM, align: "left", dir: "ltr" });
  text(ctx, txf("آخر {0} يوم", [m.days]), CARD_W - M, M + S * 6, { size: 26, weight: 600, color: DIM });

  text(ctx, tx("الوزن خلال الشهر"), CARD_W - M, S * 38, { size: 30, weight: 600, color: DIM });
  const big = fmtDelta(m.weightDiff);
  ctx.font = F(900, 240); ctx.fillStyle = CREAM; ctx.textAlign = "right"; ctx.direction = "ltr";
  ctx.fillText(big, CARD_W - M, S * 66);
  const bw = ctx.measureText(big).width;
  text(ctx, unit, CARD_W - M - bw - S * 2, S * 66, { size: 52, weight: 700, color: DIM });
  text(ctx, m.weightFrom != null ? txf("من {0} إلى {1}", [m.weightFrom, m.weightTo]) : tx("سجّل وزنك مرتين على الأقل"), CARD_W - M, S * 76, { size: 30, weight: 500, color: DIM });

  ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M, S * 88 + 0.5); ctx.lineTo(CARD_W - M, S * 88 + 0.5); ctx.stroke();

  // one clean row of three, right to left
  const rows = monthlyRows(m, unit);
  const cells = [rows[1], rows[2], rows[3]];
  const cw = (CARD_W - M * 2) / 3;
  cells.forEach((r, i) => {
    const right = CARD_W - M - i * cw;
    if (i > 0) { ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(right + cw / 2, S * 98); ctx.lineTo(right + cw / 2, S * 120); ctx.stroke(); }
    text(ctx, r.label, right, S * 100, { size: 24, weight: 600, color: DIM });
    text(ctx, r.value, right, S * 114, { size: 72, weight: 900, color: CREAM, dir: "ltr" });
    text(ctx, [r.unit, r.note].filter(Boolean).join(" · "), right, S * 121, { size: 22, weight: 500, color: FAINT });
  });

  // The axis already carries max and min on the right, so the strip needs no second pair of numbers.
  const box = { x: M, y: S * 126, w: CARD_W - M * 2 - S * 8, h: S * 14 };
  chart(ctx, m.weightSeries, box, { fill: 0.08, lineWidth: 4 });

  text(ctx, name || "", CARD_W - M, S * 152, { size: 28, weight: 600, color: CREAM });
  text(ctx, period(m), M, S * 152, { size: 22, weight: 500, color: FAINT, dir: "ltr", align: "left" });
  ctx.fillStyle = EMBER; ctx.fillRect(M, S * 158, S * 12, 4);
  return canvas;
}

/* ---------- B: dashboard ---------- */
export function drawMonthlyDashboard(canvas, m, { logo: img, unit = tx("كجم"), name = "" } = {}) {
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  stage(ctx);
  const M = S * 12;

  logo(ctx, img, CARD_W - M - S * 8, M, S * 8);
  text(ctx, tx("تقرير الشهر"), CARD_W - M - S * 10, M + S * 5, { size: 44, weight: 800 });
  text(ctx, [name, txf("آخر {0} يوم", [m.days]), period(m)].filter(Boolean).join("  ·  "), CARD_W - M - S * 10, M + S * 11, { size: 24, weight: 500, color: DIM });

  const card = { x: M, y: S * 26, w: CARD_W - M * 2, h: S * 62 };
  ctx.fillStyle = "rgba(255,255,255,.045)";
  ctx.beginPath();
  const r = 32;
  ctx.moveTo(card.x + r, card.y); ctx.arcTo(card.x + card.w, card.y, card.x + card.w, card.y + card.h, r);
  ctx.arcTo(card.x + card.w, card.y + card.h, card.x, card.y + card.h, r); ctx.arcTo(card.x, card.y + card.h, card.x, card.y, r);
  ctx.arcTo(card.x, card.y, card.x + card.w, card.y, r); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1; ctx.stroke();

  const box = { x: card.x + S * 8, y: card.y + S * 14, w: card.w - S * 16 - S * 7, h: card.h - S * 22 };
  text(ctx, tx("الوزن"), card.x + card.w - S * 6, card.y + S * 6, { size: 24, weight: 600, color: DIM });
  const chipW = S * 24, chipH = S * 6;
  const chipX = card.x + S * 6, chipY = card.y + S * 4;
  ctx.fillStyle = "rgba(255,106,26,.14)";
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(chipX, chipY, chipW, chipH, 14) : ctx.rect(chipX, chipY, chipW, chipH); ctx.fill();
  text(ctx, `${fmtDelta(m.weightDiff)} ${unit}`, chipX + chipW / 2, chipY + S * 4.2, { size: 26, weight: 800, color: EMBER, align: "center", dir: "ltr" });
  chart(ctx, m.weightSeries, box, { fill: 0.10, lineWidth: 4 });
  const ddmm = (iso) => String(iso || "").slice(8, 10) + "/" + String(iso || "").slice(5, 7);
  const lastDate = new Date().toISOString().slice(0, 10);
  text(ctx, ddmm(m.start), box.x, box.y + box.h + S * 5, { size: 20, weight: 600, color: FAINT, dir: "ltr", align: "left" });
  text(ctx, ddmm(lastDate), box.x + box.w, box.y + box.h + S * 5, { size: 20, weight: 600, color: FAINT, dir: "ltr" });

  const rows = monthlyRows(m, unit);
  // Three different figures, and the calorie average gets its own wide row below, so no number
  // appears twice on the card.
  const trio = [rows[1], rows[2], { label: tx("مجموعات"), value: String(m.sets), note: txf("في {0} يوم تمرين", [m.trainedDays]) }];
  const tw = (CARD_W - M * 2 - S * 4) / 3;
  trio.forEach((row, i) => {
    const x = M + i * (tw + S * 2), y = S * 96;
    ctx.fillStyle = "rgba(255,255,255,.045)";
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, tw, S * 20, 24) : ctx.rect(x, y, tw, S * 20); ctx.fill();
    text(ctx, row.label, x + tw - S * 3, y + S * 5, { size: 22, weight: 600, color: DIM });
    text(ctx, row.value, x + tw - S * 3, y + S * 13, { size: 64, weight: 900, color: CREAM, dir: "ltr" });
    text(ctx, row.note, x + tw - S * 3, y + S * 17, { size: 20, weight: 500, color: FAINT });
  });

  const wide = { x: M, y: S * 124, w: CARD_W - M * 2, h: S * 24 };
  ctx.fillStyle = "rgba(255,255,255,.045)";
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(wide.x, wide.y, wide.w, wide.h, 24) : ctx.rect(wide.x, wide.y, wide.w, wide.h); ctx.fill();
  text(ctx, rows[3].label, wide.x + wide.w - S * 4, wide.y + S * 6, { size: 22, weight: 600, color: DIM });
  text(ctx, rows[3].note, wide.x + wide.w - S * 4, wide.y + S * 16, { size: 20, weight: 500, color: FAINT });
  text(ctx, rows[3].value, wide.x + S * 4, wide.y + S * 15, { size: 64, weight: 900, color: EMBER, dir: "ltr", align: "left" });

  text(ctx, tx("كل رقم هنا محسوب من سجلك في التطبيق، مش تقدير"), CARD_W / 2, S * 156, { size: 24, weight: 500, color: FAINT, align: "center" });
  text(ctx, tx("اتابع تمارينك وأكلك مع GYMAK"), CARD_W / 2, CARD_H - S * 6, { size: 24, weight: 500, color: FAINT, align: "center" });
  ctx.fillStyle = EMBER; ctx.fillRect(CARD_W / 2 - S * 6, CARD_H - S * 11, S * 12, 4);
  return canvas;
}

/* ---------- C: poster ---------- */
export function drawMonthlyPoster(canvas, m, { logo: img, unit = tx("كجم"), name = "" } = {}) {
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  stage(ctx);
  const M = S * 12;

  logo(ctx, img, M, M, S * 9);
  text(ctx, txf("آخر {0} يوم", [m.days]), M, M + S * 17, { size: 26, weight: 600, color: DIM, align: "left" });
  ctx.font = F(900, 420); ctx.fillStyle = "rgba(244,241,234,.045)"; ctx.textAlign = "left"; ctx.direction = "ltr";
  ctx.fillText(String(m.days), M - S * 4, S * 96);

  const rows = monthlyRows(m, unit);
  const items = [
    { label: tx("الوزن"), value: fmtDelta(m.weightDiff), unit, note: m.weightFrom != null ? txf("من {0} إلى {1}", [m.weightFrom, m.weightTo]) : tx("مفيش قياسين") },
    { label: rows[1].label, value: rows[1].value, unit: txf("من {0}", [m.days]), note: rows[1].note },
    { label: rows[2].label, value: rows[2].value, unit: "", note: rows[2].note },
    { label: rows[3].label, value: rows[3].value, unit: rows[3].unit, note: rows[3].note },
  ];
  let y = S * 24;
  items.forEach((it, i) => {
    const accent = i === 0;
    text(ctx, it.label, CARD_W - M, y, { size: 26, weight: 600, color: DIM });
    ctx.font = F(900, 108); ctx.textAlign = "right"; ctx.direction = "ltr"; ctx.fillStyle = accent ? EMBER : CREAM;
    ctx.fillText(it.value, CARD_W - M, y + S * 13);
    const vw = ctx.measureText(it.value).width;
    if (it.unit) text(ctx, it.unit, CARD_W - M - vw - S * 2, y + S * 13, { size: 34, weight: 700, color: DIM });
    text(ctx, it.note, CARD_W - M, y + S * 19, { size: 22, weight: 500, color: FAINT });
    y += S * 26;
    if (i < items.length - 1) { ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M, y - S * 3 + 0.5); ctx.lineTo(CARD_W - M, y - S * 3 + 0.5); ctx.stroke(); }
  });

  // The line gets its own band under the last figure, so it never crosses a number.
  chart(ctx, m.weightSeries, { x: 0, y: S * 122, w: CARD_W, h: S * 30 }, { grid: false, axis: false, fill: 0, lineWidth: 5, faint: true });

  ctx.fillStyle = EMBER; ctx.fillRect(M, CARD_H - S * 12, S * 16, 6);
  text(ctx, name || tx("اتابع تمارينك وأكلك مع GYMAK"), M, CARD_H - S * 7, { size: 26, weight: 600, color: CREAM, align: "left" });
  text(ctx, period(m), CARD_W - M, CARD_H - S * 7, { size: 22, weight: 500, color: FAINT, dir: "ltr" });
  return canvas;
}

// Default used by the in-app button: the dashboard direction.
export const drawMonthlyCard = drawMonthlyDashboard;
