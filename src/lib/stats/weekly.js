import { fmtLoggedWeight } from "./format";
import { localISO, windowStart } from "../dateKey";
import { tx, txf } from "../i18n/tx";
/* Weekly summary: the last 7 days (today included) vs the 7 days before. Pure, store passed in. */
export function pctChange(cur, prev) {
  if (!prev) return cur > 0 ? null : 0; // null = "new", nothing to compare with
  return Math.round(((cur - prev) / prev) * 100);
}

export function buildWeekly(store, waterDays = []) {
  // getXInRange(n) covers today plus the n-1 days before it.
  const days = store.getWorkoutDaysInRange(7), daysAll = store.getWorkoutDaysInRange(14);
  const sets = store.getSetsInRange(7), setsAll = store.getSetsInRange(14);
  const ton = store.getTonnage(7), tonAll = store.getTonnage(14);
  const prev = { days: daysAll - days, sets: setsAll - sets, tonnage: tonAll - ton };
  const cutKey = windowStart(localISO(), 7);
  const prs = store.getRecentPRs(1000).filter((x) => x.date >= cutKey).length;
  const wd = store.getWeightDiffOverDays(6);
  const weightDiff = wd ? Math.round((wd.to - wd.from) * 10) / 10 : null; // kg
  const foodDays = typeof store.getNutritionAdherentDays === "function" ? store.getNutritionAdherentDays(7) : null;
  const kcal = typeof store.getKcalInRange === "function" ? store.getKcalInRange(7) : null;
  const kcalAll = typeof store.getKcalInRange === "function" ? store.getKcalInRange(14) : null;
  const logged = waterDays.filter((d) => d.ml > 0);
  const waterAvg = logged.length ? Math.round(logged.reduce((a, d) => a + d.ml, 0) / logged.length) : 0;
  const waterGoalDays = waterDays.filter((d) => d.ml >= d.goal && d.goal > 0).length;
  return {
    days, sets, tonnage: ton, kcal, kcalAvg: kcal == null ? null : Math.round(kcal / 7),
    kcalDelta: kcalAll == null ? null : pctChange(kcal, kcalAll - kcal),
    peakWeight: typeof store.getPeakWeight === "function" ? store.getPeakWeight(7) : null, prs, weightDiff, waterAvg, waterGoalDays, foodDays,
    streak: store.getStreak(), prev,
    daysDelta: days - prev.days, tonnageDelta: pctChange(ton, prev.tonnage),
    empty: days === 0 && sets === 0,
  };
}

export function headline(w) {
  if (w.empty) return tx("الأسبوع ده لسه فاضي. تمرينة واحدة بتبدأ السلسلة 💪");
  if (w.prs > 0) return txf(`أسبوع قوي: {0} {1} 🏆`, [w.prs, w.prs === 1 ? tx("رقم قياسي جديد") : tx("أرقام قياسية جديدة")]);
  if (w.daysDelta > 0) return txf(`زودت {0} {1} تمرين عن الأسبوع اللي فات 🔥`, [w.daysDelta, w.daysDelta === 1 ? tx("يوم") : tx("أيام")]);
  if (w.days >= 4) return tx("التزام ممتاز الأسبوع ده 🔥");
  if (w.daysDelta < 0) return tx("الأسبوع ده أقل شوية. رجّع الإيقاع بتمرينة بكرة.");
  return tx("ثبات حلو. كمّل على نفس الإيقاع.");
}

export function weeklyCardData(w, tonLabel = tx("كجم"), conv = (x) => x) {
  if (!w || w.empty) return null;
  return {
    kind: "weekly",
    title: tx("أسبوعي مع GYMAK"),
    big: `${w.days}`,
    unit: w.days === 1 ? tx("يوم تمرين") : tx("أيام تمرين"),
    sub: txf(`{0} مجموعة · أعلى وزن: {1}{2}`, [w.sets, fmtLoggedWeight(w.peakWeight == null ? null : conv(w.peakWeight), tonLabel), w.prs ? txf(` · {0} رقم قياسي`, [w.prs]) : ""]),
  };
}

/* «إيه اللي اتغير وليه»: the week's changes, each with what it means.
   Only rows the data supports are returned, and the reason line never claims
   more than the number shows. */
export function weeklyReview(w, { weightKg = null, prList = [], muscleSets = null, target = 10 } = {}) {
  if (!w || w.empty) return [];
  const rows = [];
  const kg = (x) => Math.round(x * 10) / 10;

  if (w.weightDiff != null && w.weightDiff !== 0 && weightKg > 0) {
    const pct = Math.abs((w.weightDiff / weightKg) * 100);
    rows.push({
      key: "weight",
      change: txf(w.weightDiff > 0 ? "الوزن زاد {0} كجم" : "الوزن نزل {0} كجم", [kg(Math.abs(w.weightDiff))]),
      why: txf("ده {0}% من وزنك في أسبوع. النطاق المعتاد للنزول الآمن 0.5–1% أسبوعيًا.", [Math.round(pct * 10) / 10]),
      tone: w.weightDiff > 0 ? "up" : "down",
    });
  }

  if (w.prev.sets > 0 && w.sets !== w.prev.sets) {
    const diff = w.sets - w.prev.sets;
    const pct = Math.round((diff / w.prev.sets) * 100);
    rows.push({
      key: "sets",
      change: txf(diff > 0 ? "المجموعات {0} (+{1} عن الأسبوع اللي فات)" : "المجموعات {0} ({1} عن الأسبوع اللي فات)", [w.sets, diff > 0 ? diff : diff]),
      why: pct >= 30
        ? txf("زيادة {0}% في الحجم مرة واحدة كبيرة. الزيادة المعتادة من 10 لـ20%.", [pct])
        : txf("الحجم هو اللي بيحرّك القوة، والزيادة الأسبوعية المعتادة من 10 لـ20%.", []),
      tone: diff > 0 ? "up" : "down",
    });
  } else if (w.prev.sets === 0 && w.sets > 0) {
    rows.push({ key: "sets", change: txf("أول أسبوع فيه مجموعات مسجلة ({0})", [w.sets]), why: tx("من هنا نقدر نقارن الأسابيع اللي جاية."), tone: "up" });
  }

  if (prList.length) {
    const top = prList[0];
    rows.push({
      key: "pr",
      change: txf("رقم قياسي في {0}: {1}", [top.exerciseName, fmtLoggedWeight(top.weight, tx("كجم"))]),
      why: txf("كان {0} قبل كده. الرقم بيتحسب على أعلى وزن شلته في مجموعة.", [fmtLoggedWeight(top.prevWeight || 0, tx("كجم"))]),
      tone: "up",
    });
  }

  if (muscleSets) {
    const trained = Object.entries(muscleSets).filter(([, v]) => v > 0);
    if (trained.length) {
      const [lowKey, lowVal] = trained.sort((a, b) => a[1] - b[1])[0];
      const label = { chest: tx("صدر"), back: tx("ظهر"), shoulders: tx("أكتاف"), arms: tx("ذراعين"), core: tx("بطن"), legs: tx("أرجل") }[lowKey] || lowKey;
      if (lowVal < target) {
        rows.push({
          key: "muscle",
          change: txf("أقل عضلة اشتغلت: {0} ({1} مجموعة)", [label, lowVal]),
          why: txf("الهدف {0} مجموعات أسبوعيًا للعضلة. الفرق {1} مجموعة.", [target, target - lowVal]),
          tone: "down",
        });
      }
    }
  }

  return rows;
}
