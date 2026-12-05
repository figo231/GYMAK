import { describe, it, expect } from "vitest";
import { drawCard, prCardData, achievementCardData } from "../src/lib/share/shareCard";

// Records every canvas op so the test can assert what actually lands on the card.
function recorder() {
  const ops = [];
  const ctx = new Proxy(
    {},
    {
      get(t, prop) {
        if (prop === "measureText") return (s) => ({ width: String(s).length * 20 });
        if (prop === "createLinearGradient" || prop === "createRadialGradient") return () => ({ addColorStop() {} });
        if (typeof prop === "string" && prop in t) return t[prop];
        return (...args) => {
          ops.push([String(prop), ...args]);
        };
      },
      set(t, prop, value) {
        t[prop] = value;
        return true;
      },
    }
  );
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  return { canvas, ops };
}

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{27BF}\u{FE0F}]/u;
const drawnText = (ops) => ops.filter((o) => o[0] === "fillText").map((o) => String(o[1]));
const pathOps = (ops) => ops.filter((o) => ["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "closePath"].includes(o[0]));

describe("share card icons are drawn, not emoji", () => {
  it("the PR card draws its trophy with paths and puts no emoji on the card", () => {
    const { canvas, ops } = recorder();
    drawCard(canvas, prCardData({ exerciseName: "بنش", weight: 100, prevWeight: 95 }));
    const texts = drawnText(ops);
    expect(texts).toContain("رقم قياسي جديد");
    expect(texts.filter((t) => EMOJI.test(t))).toEqual([]);
    // cup outline plus two handles, all real paths
    expect(ops.filter((o) => o[0] === "quadraticCurveTo").length).toBeGreaterThanOrEqual(2);
    expect(ops.filter((o) => o[0] === "lineTo").length).toBeGreaterThanOrEqual(2);
    expect(ops.filter((o) => o[0] === "arc").length).toBe(2);
  });

  it("the achievement card draws its medal with paths and puts no emoji on the card", () => {
    const { canvas, ops } = recorder();
    drawCard(canvas, achievementCardData({ unlocked: true, name: "أول تمرين" }));
    const texts = drawnText(ops);
    expect(texts).toContain("وسام افتُتح");
    expect(texts.filter((t) => EMOJI.test(t))).toEqual([]);
    expect(ops.filter((o) => o[0] === "arc").length).toBeGreaterThan(0);
  });

  it("card titles themselves carry no emoji", () => {
    expect(EMOJI.test(prCardData({ exerciseName: "بنش", weight: 100, prevWeight: 95 }).title)).toBe(false);
    expect(EMOJI.test(achievementCardData({ unlocked: true, name: "x" }).title)).toBe(false);
  });
});
