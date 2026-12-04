import { describe, it, expect } from "vitest";
import { bucketUsers, toCsv, csvFileName, CSV_HEADERS, fetchOwnerDashboard, CHURN_DAYS } from "../src/lib/ownerDashboard";

const now = new Date(2026, 11, 4, 22, 0);
const ago = (n) => { const d = new Date(now); d.setDate(d.getDate() - n); return d.toISOString(); };

describe("owner numbers", () => {
  it("counts active, churned and new from a server timestamp or a live device", () => {
    const { rows, counts } = bucketUsers({
      now,
      profiles: [
        { id: "a", name: "A", member_since: "2026-11-01", updated_at: ago(2) },
        { id: "b", name: "B", member_since: "2026-11-01", updated_at: ago(45) },
        { id: "c", name: "C", member_since: "2026-11-01", updated_at: ago(90), },
        { id: "d", name: "D", member_since: ago(3), updated_at: ago(2) },
        { id: "e", name: "E", member_since: "2026-10-01", updated_at: ago(70) },
      ],
      pushUsers: [{ user_id: "c", devices: 2 }],
    });
    expect(counts.total).toBe(5);
    expect(counts.active).toBe(3); // a, d, and c because a device was seen
    expect(counts.away).toBe(2); // b, e
    expect(counts.new7).toBe(1); // d
    expect(rows.find((r) => r.id === "c").recentDevices).toBe(2);
    expect(rows.find((r) => r.id === "b").state).toBe("away");
  });

  it("treats exactly the churn window as churned and a missing timestamp as unknown, not active", () => {
    const { rows } = bucketUsers({ now, profiles: [{ id: "x", updated_at: ago(CHURN_DAYS) }, { id: "y" }] });
    expect(rows.find((r) => r.id === "x").state).toBe("away");
    expect(rows.find((r) => r.id === "y").state).toBe("away");
  });
});

describe("Excel export", () => {
  const rows = [
    { name: 'كريم "المدرب"', username: "kareem", gender: "male", memberSince: "2026-11-01", lastSeen: "2026-12-03T10:00:00Z", state: "active", recentDevices: 1 },
    { name: "سارة, محمد", username: "", gender: "female", memberSince: "2026-10-01", lastSeen: "2026-10-20T10:00:00Z", state: "away", recentDevices: 0 },
  ];

  it("starts with a BOM, uses CRLF and escapes quotes and commas", () => {
    const csv = toCsv(rows, CSV_HEADERS);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("\r\n");
    expect(csv).toContain('"كريم ""المدرب"""');
    expect(csv).toContain('"سارة, محمد"');
    expect(csv.split("\r\n")[0]).toContain("الاسم");
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(3);
  });

  it("names the file with the day", () => {
    expect(csvFileName(new Date(2026, 0, 5))).toBe("gymak-users-2026-01-05.csv");
  });
});

describe("fetching", () => {
  const client = (profiles, pushPages) => {
    let call = 0;
    return {
      from: () => ({ select: () => ({ range: async (a, b) => ({ data: profiles.slice(a, b + 1), error: null }) }) }),
      rpc: async (name, args) => {
        if (name !== "owner_push_users") return { data: null, error: { message: "unknown" } };
        const page = pushPages[call++] || { users: [], has_more: false };
        expect(args.p_query).toBe("");
        return { data: page, error: null };
      },
    };
  };

  it("pages through the owner push users list and merges it with profiles", async () => {
    const profiles = [{ id: "a", name: "A", member_since: "2026-11-01", updated_at: new Date().toISOString() }, { id: "b", name: "B", member_since: "2026-11-01", updated_at: "2026-01-01T00:00:00Z" }];
    const { counts } = await fetchOwnerDashboard(client(profiles, [
      { users: [{ user_id: "b", devices: 1 }], has_more: true },
      { users: [{ user_id: "a", devices: 0 }], has_more: false },
    ]));
    expect(counts.total).toBe(2);
    expect(counts.active).toBe(2); // a is fresh, b has a live device
  });

  it("still returns profile-based numbers when the push RPC is refused", async () => {
    const profiles = [{ id: "a", member_since: "2026-11-01", updated_at: "2026-01-01T00:00:00Z" }];
    const { counts } = await fetchOwnerDashboard(client(profiles, []));
    expect(counts.total).toBe(1);
    expect(counts.away).toBe(1);
  });
});

describe("owner numbers block", () => {
  it("shows the three numbers, the export button and who left", async () => {
    const { createElement } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { act } = await import("react-dom/test-utils");
    const { default: OwnerNumbers } = await import("../src/pages/Admin/OwnerNumbers");
    const { I18nProvider } = await import("../src/hooks/useI18n.jsx");
    const el = document.createElement("div");
    document.body.appendChild(el);
    const root = createRoot(el);
    let exported = 0;
    const dash = bucketUsers({ now, profiles: [
      { id: "a", name: "نشط", updated_at: ago(1) },
      { id: "b", name: "مسافر", username: "gone", updated_at: ago(80) },
    ] });
    await act(async () => { root.render(createElement(I18nProvider, null, createElement(OwnerNumbers, { dash, onExport: () => { exported += 1; } }))); });
    const text = el.textContent;
    expect(text).toContain("نشط آخر 30 يوم");
    expect(text).toContain("ساب التطبيق");
    expect(text).toContain("مسافر");
    expect(text).toContain("@gone");
    const btn = [...el.querySelectorAll("button")].find((b) => /تصدير/.test(b.textContent));
    await act(async () => { btn.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(exported).toBe(1);
    await act(async () => { root.unmount(); });
    el.remove();
  });
});
