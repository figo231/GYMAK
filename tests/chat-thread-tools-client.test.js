import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

const inbox = vi.hoisted(() => ({ fetchChatInbox: vi.fn(), subscribeChat: vi.fn(() => () => {}) }));
// Keep the real chat helpers; only the inbox read the badge uses is replaced.
vi.mock("../src/lib/privateChat", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, fetchChatInbox: inbox.fetchChatInbox, subscribeChat: inbox.subscribeChat };
});
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));
vi.mock("@capacitor-firebase/messaging", () => ({ FirebaseMessaging: {} }));
vi.mock("../src/lib/push/ownerReceipts", () => ({ queueOwnerReceipt: vi.fn(), flushOwnerReceipts: async () => {}, collectNativeOwnerTaps: async () => [] }));
vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));

import { chatUnreadCount, refreshChatUnread, resetChatUnread, subscribeChatUnread } from "../src/lib/chatUnread";
import { readChatDraft, saveChatDraft, clearChatDraft } from "../src/lib/chatDrafts";
import { appointmentEvents, careCardPanel, fetchCareTimeline, mergeThreadItems, planEvents, trainingEvents } from "../src/lib/careTimeline";
import { sendChatMessage, setChatMute, fetchChatMuteList, hideChatMessage, fetchChatHiddenIds, chatError, CHAT_REACTIONS, reactToChatMessage, fetchChatReactions } from "../src/lib/privateChat";
import { groupThreadItems } from "../src/lib/chatGroups";
import { chatTargetFromNotification } from "../src/lib/push/pushService";
import { chatPushPayload, runChatPush } from "../supabase/functions/_shared/chatPushRunner.ts";

const client = (data, error = null) => ({ rpc: vi.fn().mockResolvedValue({ data, error }) });

beforeEach(() => {
  inbox.fetchChatInbox.mockReset();
  localStorage.clear();
  resetChatUnread();
});

describe("unread badge count", () => {
  it("sums the per-conversation unread counts the inbox already returns", async () => {
    inbox.fetchChatInbox.mockResolvedValue([{ unread: 2 }, { unread: "3" }, { unread: null }, {}]);
    expect(await refreshChatUnread()).toBe(5);
    expect(chatUnreadCount()).toBe(5);
  });

  it("notifies subscribers only when the number changes", async () => {
    const seen = [];
    const off = subscribeChatUnread((n) => seen.push(n));
    inbox.fetchChatInbox.mockResolvedValue([{ unread: 1 }]);
    await refreshChatUnread();
    await refreshChatUnread();
    inbox.fetchChatInbox.mockResolvedValue([{ unread: 0 }]);
    await refreshChatUnread();
    off();
    expect(seen).toEqual([1, 0]);
  });

  it("keeps the last number when the read fails and never throws", async () => {
    inbox.fetchChatInbox.mockResolvedValue([{ unread: 4 }]);
    await refreshChatUnread();
    inbox.fetchChatInbox.mockRejectedValue(new Error("consent_required"));
    expect(await refreshChatUnread()).toBe(4);
    resetChatUnread();
    expect(chatUnreadCount()).toBe(0);
  });
});

describe("per-thread drafts", () => {
  it("restores the text and the pending send nonce after a reload", () => {
    const nonce = "10000000-0000-4000-8000-000000000001";
    saveChatDraft("user-a", "thread-1", "نص لسه متبعتش", nonce);
    expect(readChatDraft("user-a", "thread-1")).toEqual({ body: "نص لسه متبعتش", nonce });
  });

  it("never shows one account's draft to another account", () => {
    saveChatDraft("user-a", "thread-1", "خاص", null);
    expect(readChatDraft("user-b", "thread-1")).toBeNull();
  });

  it("drops a nonce that is not a UUID and clears the entry when the text is gone", () => {
    saveChatDraft("user-a", "thread-1", "نص", "not-a-uuid");
    expect(readChatDraft("user-a", "thread-1")).toEqual({ body: "نص", nonce: null });
    saveChatDraft("user-a", "thread-1", "", null);
    expect(readChatDraft("user-a", "thread-1")).toBeNull();
    expect(localStorage.getItem("gymak_chat_drafts_v1:user-a")).toBeNull();
  });

  it("clears one thread without touching another", () => {
    saveChatDraft("user-a", "thread-1", "واحد", null);
    saveChatDraft("user-a", "thread-2", "اتنين", null);
    clearChatDraft("user-a", "thread-1");
    expect(readChatDraft("user-a", "thread-1")).toBeNull();
    expect(readChatDraft("user-a", "thread-2").body).toBe("اتنين");
  });

  it("survives a storage that refuses to write", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
    expect(() => saveChatDraft("user-a", "thread-1", "نص", null)).not.toThrow();
    spy.mockRestore();
  });
});

describe("care cards in the thread", () => {
  it("turns a training version, a nutrition plan and an appointment into cards", () => {
    expect(trainingEvents({ versions: [{ id: "v1", version: 2, created_at: "2026-12-01T10:00:00Z", snapshot: { name: "علوي/سفلي" }, change_note: "تقسيمة جديدة" }] }))
      .toEqual([{ id: "training-v1", at: "2026-12-01T10:00:00Z", type: "training", title: "علوي/سفلي", version: 2, detail: "", note: "تقسيمة جديدة" }]);
    expect(planEvents({ versions: [{ id: "p1", version: 1, created_at: "2026-12-02T10:00:00Z", title: "خطة الأسبوع الأول", change_note: "" }] })[0])
      .toMatchObject({ id: "plan-p1", type: "plan", title: "خطة الأسبوع الأول", version: 1, detail: "" });
    const appointment = appointmentEvents({ appointments: [{ id: "a1", created_at: "2026-12-03T09:00:00Z", starts_at: "2026-12-05T17:00:00Z", status: "pending", minutes: 30 }] })[0];
    expect(appointment).toMatchObject({ id: "appointment-a1", type: "appointment", status: "pending", minutes: 30, detail: "2026-12-05T17:00:00Z" });
    expect(appointment.statusLabel).toBe("مستني قبول المختص");
    expect(appointment.title).toBeUndefined();
  });

  it("says nothing when a panel is empty or missing", () => {
    expect(trainingEvents(null)).toEqual([]);
    expect(planEvents({ versions: null })).toEqual([]);
    expect(appointmentEvents(undefined)).toEqual([]);
  });

  it("never fetches cards for a chat that has none", async () => {
    expect(await fetchCareTimeline("thread-1", "direct")).toEqual([]);
  });

  it("orders cards with messages by time and puts a message first on a tie", () => {
    const rows = [{ id: "m1", created_at: "2026-12-01T10:00:00Z" }, { id: "m2", created_at: "2026-12-01T12:00:00Z" }];
    const events = [{ id: "c1", at: "2026-12-01T11:00:00Z", type: "plan" }, { id: "c2", at: "2026-12-01T12:00:00Z", type: "appointment" }];
    expect(mergeThreadItems(rows, events).map((x) => (x.kind === "message" ? x.message.id : x.event.id))).toEqual(["m1", "c1", "m2", "c2"]);
  });

  it("opens the panel that owns each card type", () => {
    expect(careCardPanel("training")).toBe("history");
    expect(careCardPanel("plan")).toBe("plan");
    expect(careCardPanel("appointment")).toBe("appointments");
  });
});

describe("thread tool calls", () => {
  it("sends a reply through chat_send_v3 with the quoted id", async () => {
    const c = client([{ id: "saved" }]);
    await sendChatMessage("thread", " نص ", "same-nonce", c, "quoted-id");
    expect(c.rpc).toHaveBeenCalledWith("chat_send_v3", { p_conversation_id: "thread", p_body: "نص", p_client_id: "same-nonce", p_reply_to: "quoted-id" });
  });

  it("sends a plain message with a null quote", async () => {
    const c = client([{ id: "saved" }]);
    await sendChatMessage("thread", "نص", "nonce", c);
    expect(c.rpc).toHaveBeenCalledWith("chat_send_v3", { p_conversation_id: "thread", p_body: "نص", p_client_id: "nonce", p_reply_to: null });
  });

  it("mutes, lists mutes, hides and lists hidden ids with the account's own session", async () => {
    const mute = client(true);
    expect(await setChatMute("thread", true, mute)).toBe(true);
    expect(mute.rpc).toHaveBeenCalledWith("chat_mute_set_v1", { p_conversation: "thread", p_muted: true });
    const list = client(["thread"]);
    expect(await fetchChatMuteList(list)).toEqual(["thread"]);
    expect(list.rpc).toHaveBeenCalledWith("chat_mute_list_v1", {});
    const hide = client(true);
    expect(await hideChatMessage("thread", "m1", true, hide)).toBe(true);
    expect(hide.rpc).toHaveBeenCalledWith("chat_hide_message_v1", { p_conversation: "thread", p_message: "m1", p_hide: true });
    const hidden = client(["m1"]);
    expect(await fetchChatHiddenIds("thread", hidden)).toEqual(["m1"]);
    expect(hidden.rpc).toHaveBeenCalledWith("chat_hide_list_v1", { p_conversation: "thread" });
  });

  it("explains the new failures in words a person can act on", () => {
    expect(chatError({ message: "invalid_reply_target" })).toContain("المحادثة");
    expect(chatError({ message: "invalid_mute" })).toContain("الكتم");
    expect(chatError({ message: "invalid_hide_target" })).toContain("المحادثة");
  });
});

describe("push routing", () => {
  it("accepts only a well-formed conversation id from a notification", async () => {
    expect(chatTargetFromNotification({ data: { chat_conversation_id: "10000000-0000-4000-8000-000000000001" } })).toBe("10000000-0000-4000-8000-000000000001");
    for (const bad of ["", "https://example.test", "/messages/x", "10000000-0000-4000-8000-00000000000", 42, null]) {
      expect(chatTargetFromNotification({ data: { chat_conversation_id: bad } }), String(bad)).toBeNull();
    }
    expect(chatTargetFromNotification({})).toBeNull();
    expect(chatTargetFromNotification(null)).toBeNull();
  });

  it("adds the conversation id to the FCM data and nothing else", async () => {
    expect(Object.keys(chatPushPayload("d", "en")).sort()).toEqual(["body", "notificationId", "priority", "title", "ttlSeconds"]);
    const withId = chatPushPayload("d", "en", undefined, "10000000-0000-4000-8000-000000000001");
    expect(withId.chatConversationId).toBe("10000000-0000-4000-8000-000000000001");
    expect(withId.body).toBe("You have a new message. Open GYMAK to view it.");
  });

  it("passes a valid claimed id through and drops a malformed one", async () => {
    const rpc = vi.fn()
      .mockResolvedValueOnce({ data: { delivery_id: "d", token: "t", language: "ar", conversation_id: "10000000-0000-4000-8000-000000000001" } })
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: { delivery_id: "e", token: "t", language: "ar", conversation_id: "not-a-uuid" } })
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: null });
    const send = vi.fn().mockResolvedValue({ ok: true, messageId: "p" });
    await runChatPush({ rpc }, send);
    expect(send.mock.calls[0][1].chatConversationId).toBe("10000000-0000-4000-8000-000000000001");
    expect(send.mock.calls[1][1]).not.toHaveProperty("chatConversationId");
  });
});

describe("wiring the app needs", () => {
  const read = (path) => readFileSync(path, "utf8");
  it("puts the unread badge on the chat tab", () => {
    const nav = read("src/components/layout/BottomNav.jsx");
    expect(nav).toContain("useChatUnread");
    expect(nav).toContain("nav-badge");
    expect(nav).toContain('item.to === "/messages"');
  });
  it("routes a tapped chat notification through the router", () => {
    expect(read("src/App.jsx")).toContain("<ChatPushRouter />");
    const router = read("src/components/ChatPushRouter.jsx");
    expect(router).toContain("gymak-open-chat");
    expect(router).toContain("router.navigate(`/messages/${id}`)");
  });
  it("keeps every thread tool reachable in the conversation screen", () => {
    const page = read("src/pages/PrivateChat/PrivateChat.jsx");
    for (const marker of ["pc-reply-strip", "pc-quote", "pc-care-card", "pc-message-hit", "startLongPress", "onContextMenu", "jumpToMessage", "hideForMe", "copyMessage", "toggleMute", "saveChatDraft", "clearChatDraft", "mergeThreadItems", "onJump={(m)=>jumpToMessage(m.id)}"]) {
      expect(page, marker).toContain(marker);
    }
  });
  it("lets a search result jump to its message", () => {
    expect(read("src/pages/PrivateChat/ChatSearchPins.jsx")).toContain("onJump");
  });
});

describe("thread display grouping", () => {
  const photo = (id, author, at) => ({ kind: "message", message: { id, author_id: author, photo_id: "p-" + id, created_at: at } });
  const text = (id, author, at) => ({ kind: "message", message: { id, author_id: author, body: "x", created_at: at } });

  it("turns photos that arrived together into one swipe row and keeps every id", () => {
    const items = groupThreadItems([photo("a", "u1", "2026-12-01T10:00:00Z"), photo("b", "u1", "2026-12-01T10:00:20Z"), photo("c", "u1", "2026-12-01T10:00:40Z")]);
    expect(items).toHaveLength(1);
    expect(items[0].kind).toBe("photos");
    expect(items[0].messages.map((m) => m.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps separate rows across a day change, another sender or a long gap", () => {
    expect(groupThreadItems([photo("a", "u1", "2026-12-01T10:00:00Z"), photo("b", "u2", "2026-12-01T10:00:10Z")]).map((i) => i.kind)).toEqual(["photos", "photos"]);
    // Local wall-clock strings: a minute apart but on either side of midnight.
    expect(groupThreadItems([photo("a", "u1", "2026-12-01T23:59:00"), photo("b", "u1", "2026-12-02T00:00:10")])).toHaveLength(2);
    expect(groupThreadItems([photo("a", "u1", "2026-12-01T10:00:00Z"), photo("b", "u1", "2026-12-01T11:00:00Z")])).toHaveLength(2);
  });

  it("never merges a text message or a card into a photo row", () => {
    const items = groupThreadItems([photo("a", "u1", "2026-12-01T10:00:00Z"), text("b", "u1", "2026-12-01T10:00:05Z"), { kind: "care", event: { id: "c1", at: "2026-12-01T10:00:06Z", type: "plan" } }]);
    expect(items.map((i) => i.kind)).toEqual(["photos", "message", "care"]);
  });

  it("marks only the last bubble of a sender run with the time", () => {
    const items = groupThreadItems([text("a", "u1", "2026-12-01T10:00:00Z"), text("b", "u1", "2026-12-01T10:00:05Z"), text("c", "u2", "2026-12-01T10:00:09Z")]);
    expect(items.map((i) => i.last)).toEqual([false, true, true]);
  });
});

describe("reactions", () => {
  it("offers a fixed small set and sends the emoji the person picked", async () => {
    const c = client([{ emoji: "A", count: 1, mine: true }]);
    expect(await reactToChatMessage("thread", "m1", CHAT_REACTIONS[0], c)).toEqual([{ emoji: "A", count: 1, mine: true }]);
    expect(c.rpc).toHaveBeenCalledWith("chat_react_v1", { p_conversation: "thread", p_message: "m1", p_emoji: CHAT_REACTIONS[0] });
    await expect(reactToChatMessage("thread", "m1", "nope", c)).rejects.toThrow("invalid_reaction");
    expect(CHAT_REACTIONS.length).toBe(6);
  });

  it("removes a reaction by sending an empty emoji", async () => {
    const c = client([]);
    await reactToChatMessage("thread", "m1", "", c);
    expect(c.rpc).toHaveBeenCalledWith("chat_react_v1", { p_conversation: "thread", p_message: "m1", p_emoji: "" });
  });

  it("reads the thread's reactions into a per-message map", async () => {
    const chips = [{ emoji: "B", count: 2, mine: false }];
    const c = client([{ message_id: "m1", chips }, { message_id: "m2", chips: [] }]);
    expect(await fetchChatReactions("thread", c)).toEqual({ m1: chips, m2: [] });
  });
});

describe("the three review fixes stay fixed", () => {
  const read = (path) => readFileSync(path, "utf8");
  it("the card label and the card title never say the same thing", () => {
    const plan = planEvents({ versions: [{ id: "p1", version: 2, created_at: "2026-12-02T10:00:00Z", title: "خطة الأسبوع الأول", change_note: "" }] })[0];
    expect(plan.title).toBe("خطة الأسبوع الأول");
    expect(plan.title).not.toContain("نسخة خطة تغذية");
    const training = trainingEvents({ versions: [{ id: "t1", version: 2, created_at: "2026-12-02T10:00:00Z", snapshot: { name: "علوي/سفلي" }, change_note: "" }] })[0];
    expect(training.title).toBe("علوي/سفلي");
    expect(training.version).toBe(2);
    expect(planEvents({ versions: [{ id: "p2", version: 3, created_at: "2026-12-02T10:00:00Z", title: "", change_note: "" }] })[0].title).toBe("خطة تغذية 3");
  });

  it("the photo time has its own line and never sits over the caption", () => {
    const css = read("src/pages/PrivateChat/conversation.css");
    expect(css).toContain(".pc-photo-slide time { position: static;");
    expect(css).not.toMatch(/\.pc-photo-slide time \{[^}]*position: absolute/);
    expect(css).toContain(".pc-photo-slide { display: flex; flex-direction: column; }");
  });

  it("reaction chips sit under the bubble, not on it", () => {
    const page = read("src/pages/PrivateChat/PrivateChat.jsx");
    const css = read("src/pages/PrivateChat/conversation.css");
    const chipIndex = page.indexOf('className={"pc-reactions "');
    const articleClose = page.lastIndexOf("</article>", chipIndex);
    expect(chipIndex).toBeGreaterThan(-1);
    expect(articleClose).toBeGreaterThan(-1);
    expect(articleClose).toBeLessThan(chipIndex);
    expect(css).toContain(".pc-reactions.mine { align-self: flex-start; }");
    expect(css).toContain(".pc-reactions.theirs { align-self: flex-end; }");
  });

  it("the appointment card says the kind once, then the day and time", () => {
    const label = "ميعاد متابعة";
    const appointment = appointmentEvents({ appointments: [{ id: "a1", created_at: "2026-12-03T09:00:00Z", starts_at: "2026-12-05T17:00:00Z", status: "accepted", minutes: 30 }] })[0];
    expect(appointment.statusLabel).toBe("مؤكد");
    expect(appointment.statusLabel).not.toContain("ميعاد");
    expect(label).not.toContain(appointment.statusLabel);
    // The title is the appointment's own time, never a status sentence.
    const page = read("src/pages/PrivateChat/PrivateChat.jsx");
    expect(page).toContain("<strong>{careWhen(event.detail)}</strong>");
    expect(page).toContain("{event.statusLabel}");
  });

  it("a muted conversation reads as muted in the inbox list too", () => {
    const page = read("src/pages/PrivateChat/PrivateChat.jsx");
    expect(page).toContain("pc-muted-mark");
    expect(page).toContain("fetchChatMuteList().then");
  });
});
