// Guards the edge-function side of the 2027-01-02 audit: the broadcast quota is
// consumed by the atomic database function, and track-event only counts events
// for a real, sent notification that actually targeted the caller's token.
// These read the deployed sources; the database behaviour itself is covered in
// security-audit-20270102-database.test.js.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

describe("admin broadcast quota", () => {
  const src = read("supabase/functions/_shared/rateLimit.ts");
  it("consumes the quota through the atomic database function", () => {
    expect(src).toContain('rpc("consume_admin_send_quota"');
    expect(src).toContain("p_limit");
    expect(src).toContain("p_window");
  });
  it("no longer reads the counter and writes it back", () => {
    expect(src).not.toMatch(/from\("admin_rate_limits"\)/);
    expect(src).not.toContain("send_count: currentCount + 1");
  });
  it("treats anything but an explicit allowed row as refused", () => {
    expect(src).toContain('row?.allowed === true');
  });
});

describe("track-event", () => {
  const src = read("supabase/functions/track-event/index.ts");
  it("still requires a signed-in user and a token they own", () => {
    expect(src).toContain("verifyUser(req)");
    expect(src).toContain("tokenRow.user_id !== ctx.userId");
  });
  it("requires the notification to exist and to have been sent", () => {
    expect(src).toContain('from("notifications")');
    expect(src).toContain('["sending", "sent"].includes(notification.status)');
  });
  it("requires the caller's token to be a target when the campaign is token-targeted", () => {
    expect(src).toContain('from("notification_deliveries")');
    expect(src).toContain("Notification was not sent to this token");
  });
});
