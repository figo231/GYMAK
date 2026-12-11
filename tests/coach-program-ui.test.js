// The trainee's screen: a coach-authored program arrives as a body, gets
// imported once, and then behaves like any program ("تطبيق البرنامج").
import { it, expect, beforeEach, afterEach, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { createElement } from "react";
import Store from "../src/lib/store/gymakStore";

const h = vi.hoisted(() => ({ assignment: null, sent: [] }));

vi.mock("../src/lib/coach/coachApi", () => ({
  isCoach: async () => false,
  myInvites: async () => [],
  myTrainees: async () => [],
  sentAssignments: async () => h.sent,
  assignProgram: async () => {},
  latestAssignment: async () => h.assignment,
  respondInvite: async () => {},
  inviteTrainee: async () => {},
  revokeLink: async () => {},
  traineeReport: async () => ({ errors: false }),
}));

const customProgram = () => ({
  name: "برنامج مدربك",
  days: [
    { title: "يوم أ", exerciseIds: ["squat-barbell", "bench-press-barbell"], plan: { "squat-barbell": { sets: 5, reps: 5 } } },
    { title: "يوم ب", exerciseIds: ["deadlift"], plan: {} },
  ],
});

let container, root;

async function mountCoach() {
  const { default: Coach } = await import("../src/pages/Coach/Coach.jsx");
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
            createElement(MemoryRouter, null, createElement(Coach)))))))));
  // let the page's load() effects settle
  await act(async () => { await Promise.resolve(); });
  await act(async () => { await Promise.resolve(); });
  await act(async () => { await Promise.resolve(); });
}

const button = (label) => [...container.querySelectorAll("button")].find((b) => b.textContent.trim() === label);

beforeEach(() => {
  localStorage.clear();
  Store.resetAllData();
  h.assignment = null;
  h.sent = [];
  container = document.createElement("div");
  document.body.append(container);
});
afterEach(() => { act(() => root?.unmount()); root = null; container.remove(); });

it("imports a coach's custom program and applies it", async () => {
  h.assignment = { id: "a1", coach_email: "coach@example.com", program_id: "custom-coach-1", note: "", created_at: "2026-12-11T10:00:00Z", program: customProgram() };
  await mountCoach();

  expect(container.textContent).toContain("برنامج من مدربك");
  expect(container.textContent).toContain("برنامج مدربك");
  expect(container.textContent).toContain("دي نسخة من برنامج مدربك وقت ما بعتهالك");
  expect(Store.getPrograms().some((p) => p.id === "custom-coach-1")).toBe(true);
  expect(Store.getProgramDays("custom-coach-1").map((d) => d.title)).toEqual(["يوم أ", "يوم ب"]);

  const apply = button("تطبيق البرنامج");
  expect(apply).toBeTruthy();
  act(() => { apply.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  expect(Store.getActiveProgram().id).toBe("custom-coach-1");
});

it("says how many exercises were left out instead of dropping them silently", async () => {
  h.assignment = {
    id: "a1", coach_email: "coach@example.com", program_id: "custom-coach-2", note: "", created_at: "2026-12-11T10:00:00Z",
    program: { name: "برنامج مدربك", days: [{ title: "يوم أ", exerciseIds: ["squat-barbell", "coach-private-move"], plan: {} }] },
  };
  await mountCoach();
  expect(container.textContent).toContain("اتشال 1 تمرين مش موجود في مكتبتك.");
  expect(Store.getProgramDays("custom-coach-2")[0].exercises.map((e) => e.id)).toEqual(["squat-barbell"]);

  // The count is measured against the device's library, not remembered from the
  // import, so it is still there after a reload.
  act(() => root.unmount());
  container.remove();
  container = document.createElement("div");
  document.body.append(container);
  await mountCoach();
  expect(container.textContent).toContain("اتشال 1 تمرين مش موجود في مكتبتك.");
});

it("shows the problem and a retry when nothing can be imported", async () => {
  h.assignment = {
    id: "a1", coach_email: "coach@example.com", program_id: "custom-coach-3", note: "", created_at: "2026-12-11T10:00:00Z",
    program: { name: "برنامج مدربك", days: [{ title: "يوم أ", exerciseIds: ["coach-private-move"], plan: {} }] },
  };
  await mountCoach();
  expect(container.querySelector('[data-testid="coach-program-import-failed"]')).toBeTruthy();
  expect(container.textContent).toContain("البرنامج اللي بعتهولك فيه تمارين مش موجودة في مكتبتك");
  expect(Store.getPrograms().some((p) => p.id === "custom-coach-3")).toBe(false);
  expect(button("جرّب تاني")).toBeTruthy();
});

it("a built-in program still works and shows no snapshot note", async () => {
  h.assignment = { id: "a1", coach_email: "coach@example.com", program_id: "strength-5x5", note: "ابدأ خفيف", created_at: "2026-12-11T10:00:00Z", program: null };
  await mountCoach();
  expect(container.textContent).toContain("برنامج من مدربك");
  expect(container.textContent).toContain("Strength 5x5");
  expect(container.textContent).toContain("ابدأ خفيف");
  expect(container.textContent).not.toContain("دي نسخة من برنامج مدربك");
  act(() => { button("تطبيق البرنامج").dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  expect(Store.getActiveProgram().id).toBe("strength-5x5");
});

it("a program the trainee cannot see still does not render a card", async () => {
  // A women's-only built-in sent to a male trainee: unchanged behaviour.
  Store.setGender("male");
  h.assignment = { id: "a1", coach_email: "coach@example.com", program_id: "glutes-tone", note: "", created_at: "2026-12-11T10:00:00Z", program: null };
  await mountCoach();
  expect(container.textContent).not.toContain("برنامج من مدربك");
  expect(Store.getActiveProgram()).toBe(null);
});
