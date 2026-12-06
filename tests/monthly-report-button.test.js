import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { createElement } from "react";

// The drawing itself is tested in monthly-report-entry.test.js against a stub canvas.
// This one checks the button on the stats screen: that it exists, that it asks for the report
// from the real store, and that it tells the person what happened.
const saveMonthlyReport = vi.fn();
vi.mock("../src/lib/share/monthlyReport", () => ({ saveMonthlyReport: (...a) => saveMonthlyReport(...a), buildMonthlyReportPng: vi.fn() }));
vi.mock("../src/lib/update/UpdateService", () => ({ default: { hasPendingApk: () => false } }));

let container, root;

async function mountStats() {
  const { default: Stats } = await import("../src/pages/Stats/Stats.jsx");
  const { MemoryRouter } = await import("react-router-dom");
  const { ThemeProvider } = await import("../src/hooks/useTheme.jsx");
  const { I18nProvider } = await import("../src/hooks/useI18n.jsx");
  const { ToastProvider } = await import("../src/hooks/useToast.jsx");
  const { DialogProvider } = await import("../src/hooks/useDialog.jsx");
  const { AuthProvider } = await import("../src/hooks/useAuth.jsx");
  root = createRoot(container);
  act(() => root.render(createElement(ThemeProvider, null,
    createElement(I18nProvider, null,
      createElement(AuthProvider, null,
        createElement(ToastProvider, null,
          createElement(DialogProvider, null,
            createElement(MemoryRouter, null, createElement(Stats)))))))));
}

describe("the monthly report button", () => {
  beforeEach(() => {
    vi.resetModules();
    saveMonthlyReport.mockReset();
    localStorage.clear();
    localStorage.setItem("gymak_local_data_owner_v1", "u1");
    const today = new Date();
    const ago = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
    localStorage.setItem("gymak_state_v1", JSON.stringify({
      weightLogs: [21, 14, 7, 0].map((n, i) => ({ date: ago(n), weight: 88 - i })),
      workoutDays: [], exerciseLogs: {}, foodLog: [], cheatDays: [], prHistory: [], savedMeals: [],
    }));
    container = document.createElement("div");
    document.body.appendChild(container);
  });
  afterEach(() => { act(() => root.unmount()); container.remove(); });

  it("exists on the stats screen and asks for the report from the store", async () => {
    saveMonthlyReport.mockResolvedValue({ ok: true, saved: true });
    await mountStats();
    const btn = container.querySelector('[data-testid="monthly-report-btn"]');
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain("تقرير الشهر");
    await act(async () => { btn.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(saveMonthlyReport).toHaveBeenCalledOnce();
    expect(saveMonthlyReport.mock.calls[0][0]).toBeTruthy();
    expect(container.textContent).toContain("اتحفظت صورة التقرير");
  });

  it("says there is not enough data instead of failing silently", async () => {
    saveMonthlyReport.mockResolvedValue({ ok: false, reason: "empty" });
    await mountStats();
    const btn = container.querySelector('[data-testid="monthly-report-btn"]');
    await act(async () => { btn.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(container.textContent).toContain("مفيش بيانات كفاية");
  });
});
