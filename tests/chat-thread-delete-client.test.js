import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));
vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));

import { deleteChatThread, fetchChatInbox, fetchChatThread, chatError } from "../src/lib/privateChat";
import { EN_EXTRA } from "../src/lib/i18n/enExtra";

const client = (handler) => ({ rpc: vi.fn(handler) });
const missing = { data: null, error: { code: "PGRST202", message: "Could not find the function public.chat_inbox_v7 in the schema cache" } };

beforeEach(() => { localStorage.clear(); });

describe("delete for me: the conversation leaves my inbox only", () => {
  it("calls the per-account delete with the conversation id and nothing else", async () => {
    const c = client(async () => ({ data: { deleted: true, conversation_id: "t1" }, error: null }));
    const result = await deleteChatThread("t1", c);
    expect(c.rpc).toHaveBeenCalledWith("chat_thread_delete_v1", { p_conversation: "t1" });
    expect(result).toMatchObject({ deleted: true });
  });

  it("reads the inbox from v7 first, so a deleted thread is already gone", async () => {
    const c = client(async (name) => ({ data: name === "chat_inbox_v7" ? [{ id: "kept" }] : [{ id: "old" }], error: null }));
    expect(await fetchChatInbox(null, c)).toEqual([{ id: "kept" }]);
    expect(c.rpc).toHaveBeenCalledTimes(1);
    expect(c.rpc.mock.calls[0][0]).toBe("chat_inbox_v7");
  });

  it("falls back to v6 when the server has no v7 yet, and never past a real error", async () => {
    const old = client(async (name) => (name === "chat_inbox_v7" ? missing : { data: [{ id: "old" }], error: null }));
    expect(await fetchChatInbox(null, old)).toEqual([{ id: "old" }]);
    expect(old.rpc.mock.calls.map((call) => call[0])).toEqual(["chat_inbox_v7", "chat_inbox_v6"]);

    const failing = client(async () => ({ data: null, error: { code: "42501", message: "consent_required" } }));
    await expect(fetchChatInbox(null, failing)).rejects.toMatchObject({ message: "consent_required" });
    expect(failing.rpc).toHaveBeenCalledTimes(1);
  });

  it("still opens one thread by id through the same chain", async () => {
    const c = client(async () => ({ data: [{ id: "t1", preview: "آخر رسالة" }], error: null }));
    expect(await fetchChatThread("t1", c)).toMatchObject({ id: "t1" });
    expect(c.rpc).toHaveBeenCalledWith("chat_inbox_v7", { p_only: "t1" });
  });

  it("explains a delete that no longer applies instead of a generic failure", () => {
    expect(chatError(new Error("invalid_delete_thread"))).toContain("المحادثة مش متاحة");
  });
});

describe("inbox row: long press, sheet, confirm", () => {
  const jsx = readFileSync("src/pages/PrivateChat/PrivateChat.jsx", "utf8");
  const css = readFileSync("src/pages/PrivateChat/inbox25.css", "utf8");

  it("opens the row sheet from a long press, a right-click and the keyboard", () => {
    for (const text of [
      "onPointerDown={(e)=>startRowPress(r,e)}",
      "onPointerMove={moveRowPress}",
      "onPointerUp={endRowPress}",
      "onContextMenu={(e)=>{e.preventDefault();openRowSheet(r);}}",
      "onClick={rowClick}",
      "function startRowPress(row, event)",
      "setTimeout(() => { rowPress.current = null; rowPressedAt.current = Date.now(); openRowSheet(row); }, 450)",
    ]) expect(jsx).toContain(text);
  });

  it("swallows the tap that ends the long press instead of opening the thread", () => {
    expect(jsx).toContain("function rowClick(event) { if (Date.now() - rowPressedAt.current < 700) event.preventDefault(); }");
  });

  it("offers «امسح المحادثة» behind a confirmation step, in the existing sheet", () => {
    for (const text of [
      'className="pc-actions-backdrop inbox-actions-backdrop"',
      'className="pc-actions-sheet"',
      "tx(\"امسح المحادثة\")",
      "{rowConfirm",
      "onClick={()=>setRowConfirm(true)}",
      "onClick={()=>deleteThread(rowSheet)}",
      "هتتشال من محادثاتك إنت بس.",
    ]) expect(jsx).toContain(text);
  });

  it("drops the row from the list and refreshes the badge after the delete", () => {
    expect(jsx).toContain("setRows((old) => old.filter((x) => x.id !== row.id));");
    expect(jsx).toContain("scheduleChatUnread(0);");
  });

  it("keeps the sheet anchored to the screen, since the inbox page is not positioned", () => {
    expect(css).toContain(".inbox-actions-backdrop{position:fixed}");
    expect(css).toContain(".inbox-list .pc-thread{-webkit-user-select:none;user-select:none");
  });

  it("has an English entry for every new string", () => {
    for (const ar of ["خيارات المحادثة", "امسح المحادثة", "لسه مفيش رسائل", "المحادثة مش متاحة. حدّث القايمة وجرب تاني."]) {
      expect(EN_EXTRA[ar]).toBeTruthy();
    }
    expect(EN_EXTRA["هتتشال من محادثاتك إنت بس. الطرف التاني مش هيحصله أي تغيير، ومفيش رسالة هتتمسح. لو وصلك منه رسالة جديدة، المحادثة هترجع تاني زي ما هي."]).toContain("only");
  });
});
