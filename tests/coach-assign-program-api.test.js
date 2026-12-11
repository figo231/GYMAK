// The network side of sending a program: what actually goes into the row.
// Supabase is stubbed, so these tests see the exact payload the coach's app sends.
import { describe, it, expect, beforeEach, vi } from "vitest";

const h = vi.hoisted(() => ({
  user: { id: "coach-1", email: "Coach@Example.com" },
  inserts: [],
  rows: [],
  error: null,
  missingProgramColumn: false,
  selects: [],
}));

vi.mock("../src/lib/supabaseClient", () => {
  const missing = { code: "PGRST204", message: "Could not find the 'program' column of 'coach_assignments' in the schema cache" };
  const make = () => {
    const q = { cols: "", mode: "select", row: null };
    q.select = (cols) => { q.cols = cols; h.selects.push(cols); return q; };
    q.insert = (row) => { q.row = row; h.inserts.push(row); q.mode = "insert"; return q; };
    q.eq = () => q;
    q.order = () => q;
    q.limit = () => q;
    q.then = (resolve) => {
      if (q.mode === "insert") {
        const bad = h.missingProgramColumn && q.row && "program" in q.row;
        return resolve({ data: null, error: bad ? missing : h.error });
      }
      const bad = h.missingProgramColumn && q.cols.split(",").includes("program");
      return resolve({ data: bad ? null : h.rows, error: bad ? missing : h.error });
    };
    return q;
  };
  return {
    supabase: {
      auth: { getUser: async () => ({ data: { user: h.user } }) },
      from: () => make(),
    },
    supabaseConfig: null,
  };
});

const { assignProgram, latestAssignment, sentAssignments } = await import("../src/lib/coach/coachApi");

const body = {
  name: "برنامج المدرب",
  days: [{ title: "يوم أ", exerciseIds: ["squat-barbell"], plan: { "squat-barbell": { sets: 5, reps: 5 } } }],
};

beforeEach(() => {
  h.inserts = []; h.rows = []; h.error = null; h.missingProgramColumn = false; h.selects = [];
});

describe("assignProgram", () => {
  it("sends a custom program's body with the id", async () => {
    await assignProgram("trainee-1", "custom-abc", "  ", body);
    expect(h.inserts).toHaveLength(1);
    expect(h.inserts[0]).toMatchObject({
      coach_id: "coach-1", coach_email: "coach@example.com", trainee_id: "trainee-1", program_id: "custom-abc", note: null,
    });
    expect(h.inserts[0].program).toEqual(body);
  });

  it("sends only the id for a built-in program, exactly as before", async () => {
    await assignProgram("trainee-1", "strength-5x5");
    expect(h.inserts[0].program_id).toBe("strength-5x5");
    expect("program" in h.inserts[0]).toBe(false);
  });

  it("strips anything the body should not carry", async () => {
    await assignProgram("trainee-1", "custom-abc", "", {
      name: "x", coachEmail: "leak@example.com",
      days: [{ title: "d", exerciseIds: ["squat-barbell", "bad id!"], plan: { "squat-barbell": { sets: 500, reps: 5 } }, note: "x" }],
    });
    expect(h.inserts[0].program).toEqual({ name: "x", days: [{ title: "d", exerciseIds: ["squat-barbell"], plan: { "squat-barbell": { sets: 20, reps: 5 } } }] });
  });

  it("never reports success when the database cannot take the body yet", async () => {
    h.missingProgramColumn = true;
    await expect(assignProgram("trainee-1", "custom-abc", "", body)).rejects.toThrow(/البرامج الخاصة/);
  });

  it("still passes a real database error through", async () => {
    h.error = { message: "new row violates row-level security policy" };
    await expect(assignProgram("trainee-1", "custom-abc", "", body)).rejects.toThrow(/row-level security/);
  });
});

describe("reading assignments", () => {
  it("latestAssignment carries the program body", async () => {
    h.rows = [{ id: "a1", coach_email: "coach@example.com", program_id: "custom-abc", note: null, created_at: "2026-12-11T00:00:00Z", program: body }];
    const a = await latestAssignment();
    expect(a.program).toEqual(body);
    expect(h.selects[0]).toContain("program");
  });

  it("latestAssignment still works on a database without the new column", async () => {
    h.missingProgramColumn = true;
    h.rows = [{ id: "a1", program_id: "strength-5x5" }];
    const a = await latestAssignment();
    expect(a.program_id).toBe("strength-5x5");
    expect(h.selects).toHaveLength(2); // tried with the body, then without
  });

  it("sentAssignments carries the body so a deleted custom program still shows its name", async () => {
    h.rows = [{ id: "a1", program_id: "custom-abc", note: null, created_at: "2026-12-11T00:00:00Z", program: body }];
    const sent = await sentAssignments("trainee-1");
    expect(sent[0].program.name).toBe("برنامج المدرب");
  });

  it("sentAssignments falls back on a database without the new column", async () => {
    h.missingProgramColumn = true;
    h.rows = [{ id: "a1", program_id: "strength-5x5" }];
    expect(await sentAssignments("trainee-1")).toHaveLength(1);
    expect(h.selects).toHaveLength(2);
  });
});
