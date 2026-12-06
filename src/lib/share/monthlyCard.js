import { tx, txf } from "../i18n/tx";
import { monthlyHeadline, monthlyRows } from "../stats/monthly";
/* The 30 day report as one image: same stage as the share cards (dark, ember, cream),
   drawn on a canvas with no network and no dependencies. */
const W = 1080, H = 1350;
const FONT = "GymakSans, Tahoma, Arial, sans-serif";
const EMBER = "#FF6A1A";
const CREAM = "#F4F1EA";
const DIM = "rgba(244,241,234,.62)";

function wrap(ctx, text, maxW) {
  const words = String(text).split(" "); const lines = []; let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function spark(ctx, series, x, y, w, h) {
  const pts = (series || []).filter((p) => Number.isFinite(p.weight));
  if (pts.length < 2) {
    ctx.fillStyle = DIM; ctx.font = `500 34px ${FONT}`; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.fillText(tx("سجّل وزنك مرتين على الأقل عشان يظهر الخط هنا"), x + w / 2, y + h / 2);
    return;
  }
  const ws = pts.map((p) => p.weight);
  const min = Math.min(...ws), max = Math.max(...ws), span = max - min || 1;
  const px = (i) => x + (w * i) / (pts.length - 1);
  const py = (v) => y + h - ((v - min) / span) * h;
  ctx.beginPath();
  pts.forEach((p, i) => { const cx = px(i), cy = py(p.weight); if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy); });
  ctx.strokeStyle = EMBER; ctx.lineWidth = 8; ctx.lineJoin = "round"; ctx.stroke();
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  ctx.fillStyle = "rgba(255,106,26,.16)"; ctx.fill();
  ctx.beginPath(); ctx.arc(px(pts.length - 1), py(pts[pts.length - 1].weight), 12, 0, Math.PI * 2); ctx.fillStyle = EMBER; ctx.fill();
  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = `500 30px ${FONT}`;
  ctx.fillText(`${pts[0].weight}`, px(0), y + h + 44);
  ctx.fillText(`${pts[pts.length - 1].weight}`, px(pts.length - 1), y + h + 44);
}

export function drawMonthlyCard(canvas, m, { unit = tx("كجم"), name = "" } = {}) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0B0C0F"; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 420, 40, W / 2, 420, 760);
  glow.addColorStop(0, "rgba(255,106,26,.26)"); glow.addColorStop(1, "rgba(255,106,26,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = EMBER; ctx.fillRect(0, 0, W, 14); ctx.fillRect(0, H - 14, W, 14);
  ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 3; ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.textAlign = "center";
  ctx.direction = "ltr"; ctx.fillStyle = EMBER; ctx.font = `800 56px ${FONT}`;
  ctx.fillText("GYMAK", W / 2, 158);

  ctx.direction = "rtl"; ctx.fillStyle = CREAM; ctx.font = `800 62px ${FONT}`;
  ctx.fillText(txf("تقرير {0} يوم", [m.days]), W / 2, 258);
  ctx.fillStyle = DIM; ctx.font = `500 38px ${FONT}`;
  wrap(ctx, monthlyHeadline(m), W - 220).slice(0, 2).forEach((l, i) => ctx.fillText(l, W / 2, 322 + i * 52));

  spark(ctx, m.weightSeries, 120, 430, W - 240, 190);

  const rows = monthlyRows(m, unit);
  const cw = (W - 240 - 28) / 2, ch = 214, top = 720;
  rows.forEach((r, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 120 + col * (cw + 28), y = top + row * (ch + 26);
    ctx.fillStyle = "rgba(255,255,255,.04)"; ctx.beginPath();
    const rad = 26;
    ctx.moveTo(x + rad, y); ctx.arcTo(x + cw, y, x + cw, y + ch, rad); ctx.arcTo(x + cw, y + ch, x, y + ch, rad);
    ctx.arcTo(x, y + ch, x, y, rad); ctx.arcTo(x, y, x + cw, y, rad); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = `600 32px ${FONT}`;
    ctx.fillText(r.label, x + cw / 2, y + 56);
    ctx.direction = "ltr"; ctx.fillStyle = CREAM; ctx.font = `800 84px ${FONT}`;
    let size = 84;
    while (ctx.measureText(r.value).width > cw - 90 && size > 44) { size -= 6; ctx.font = `800 ${size}px ${FONT}`; }
    ctx.fillText(r.value, x + cw / 2, y + 140);
    ctx.direction = "rtl"; ctx.fillStyle = DIM; ctx.font = `500 28px ${FONT}`;
    ctx.fillText([r.unit, r.note].filter(Boolean).join(" · "), x + cw / 2, y + 186);
  });

  // The name and the date range sit under the cards, so they start below their bottom edge
  // (720 + two rows of 214 + one gap of 26 = 1174) rather than on it.
  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = CREAM; ctx.font = `600 34px ${FONT}`;
  if (name) ctx.fillText(name, W / 2, 1218);
  const ddmm = (iso) => String(iso || "").slice(8, 10) + "/" + String(iso || "").slice(5, 7);
  ctx.direction = "ltr"; ctx.fillStyle = "rgba(244,241,234,.45)"; ctx.font = `500 28px ${FONT}`;
  ctx.fillText(`${ddmm(m.start)} - ${ddmm(new Date().toISOString().slice(0, 10))}`, W / 2, 1258);
  ctx.direction = "rtl";
  ctx.fillStyle = "rgba(244,241,234,.45)"; ctx.font = `500 26px ${FONT}`;
  ctx.fillText(tx("اتابع تمارينك وأكلك مع GYMAK"), W / 2, 1296);
  return canvas;
}
