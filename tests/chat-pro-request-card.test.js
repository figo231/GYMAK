import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));
vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));

import { answerProfessionalRequest, listProfessionalRequests, pendingIncomingRequests } from "../src/lib/professionals";

const client = (handler) => ({ rpc: vi.fn(handler) });
const page = readFileSync(process.cwd() + "/src/pages/PrivateChat/PrivateChat.jsx", "utf8");

describe("the chat tab shows a contact request that is waiting for an answer", () => {
  it("keeps only incoming pending requests", () => {
    const rows = [
      { id: "a", incoming: true, status: "pending", peer_label: "سارة" },
      { id: "b", incoming: true, status: "accepted" },
      { id: "c", incoming: false, status: "pending" },
      { id: "d", incoming: true, status: "declined" },
      null,
    ];
    expect(pendingIncomingRequests(rows).map((r) => r.id)).toEqual(["a"]);
    expect(pendingIncomingRequests(null)).toEqual([]);
  });

  it("reads the requests from professional_request_list and answers through professional_request_answer", async () => {
    const c = client(async (name) => ({ data: name === "professional_request_list" ? [{ id: "a", incoming: true, status: "pending" }] : { ok: true }, error: null }));
    expect(await listProfessionalRequests(null, c)).toEqual([{ id: "a", incoming: true, status: "pending" }]);
    expect(c.rpc.mock.calls[0][0]).toBe("professional_request_list");

    await answerProfessionalRequest("a", "accept", c);
    expect(c.rpc).toHaveBeenLastCalledWith("professional_request_answer", { p_id: "a", p_action: "accept" });
    await answerProfessionalRequest("a", "decline", c);
    expect(c.rpc).toHaveBeenLastCalledWith("professional_request_answer", { p_id: "a", p_action: "decline" });
  });

  it("renders the card in the inbox with a working accept and decline, and says who is asking", () => {
    expect(page).toContain('aria-label={tx("طلبات التواصل")}');
    expect(page).toContain("pendingIncomingRequests(list)");
    expect(page).toContain('onClick={() => answerProRequest(r, "accept")}');
    expect(page).toContain('onClick={() => answerProRequest(r, "decline")}');
    expect(page).toContain("{r.peer_label || tx(\"عضو\")}");
    expect(page).toContain("القبول بيفتح رسائل خاصة بس، مش متابعة تمرين.");
    // the buttons are disabled while one answer is in flight, so nothing double-sends
    expect(page).toContain("disabled={!!proBusy}");
  });

  it("only asks for contact requests when the loaded role is a coach or a doctor", () => {
    expect(page).toContain('const isProfessional = role === "coach" || role === "doctor";');
    expect(page).toContain("if (isProfessional) listProfessionalRequests()");
    expect(page).toContain("<Inbox role={boot.role} />");
  });

  it("shows nothing when there is no waiting request", () => {
    expect(page).toContain("{(proReqs.length > 0 || proNote) &&");
  });
});
