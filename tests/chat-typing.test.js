import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));

import {
  subscribeTyping,
  typingFresh,
  shouldSendTyping,
  typingChannelName,
  TYPING_TTL_MS,
  TYPING_THROTTLE_MS,
} from "../src/lib/chatTyping";

function fakeClient() {
  const handlers = [];
  const sent = [];
  const channels = [];
  let removed = 0;
  const client = {
    channel(name, opts) {
      const ch = {
        name,
        opts,
        on(_type, filter, cb) { handlers.push({ filter, cb }); return ch; },
        subscribe() { return ch; },
        send(message) { sent.push(message); },
      };
      channels.push(ch);
      return ch;
    },
    removeChannel() { removed += 1; },
  };
  return { client, handlers, sent, channels, removed: () => removed };
}

beforeEach(() => { vi.useRealTimers(); });

describe("typing hint: realtime only, nothing stored", () => {
  it("uses one channel per conversation and never subscribes to its own echo", () => {
    const f = fakeClient();
    subscribeTyping("t1", "me", () => {}, f.client);
    expect(f.channels[0].name).toBe(typingChannelName("t1"));
    expect(f.channels[0].name).toBe("chat-typing-t1");
    expect(f.channels[0].opts).toEqual({ config: { broadcast: { self: false } } });
  });

  it("shows the other side typing, ignores my own signal and clears it on its own", () => {
    vi.useFakeTimers();
    const f = fakeClient();
    const seen = [];
    const handle = subscribeTyping("t1", "me", (on) => seen.push(on), f.client);
    f.handlers[0].cb({ payload: { from: "me", at: Date.now() } });
    expect(seen).toEqual([]);
    f.handlers[0].cb({ payload: { from: "peer", at: Date.now() } });
    expect(seen).toEqual([true]);
    vi.advanceTimersByTime(TYPING_TTL_MS);
    expect(seen).toEqual([true, false]);
    handle.stop();
  });

  it("sends one hint per throttle window, with no message text in the payload", () => {
    vi.useFakeTimers();
    const f = fakeClient();
    const handle = subscribeTyping("t1", "me", () => {}, f.client);
    handle.notify();
    handle.notify();
    expect(f.sent).toHaveLength(1);
    expect(Object.keys(f.sent[0].payload).sort()).toEqual(["at", "from"]);
    expect(f.sent[0]).toMatchObject({ type: "broadcast", event: "typing", payload: { from: "me" } });
    vi.advanceTimersByTime(TYPING_THROTTLE_MS);
    handle.notify();
    expect(f.sent).toHaveLength(2);
    handle.stop();
  });

  it("a signal older than the window is not typing any more", () => {
    const now = 1_000_000;
    expect(typingFresh(now - 10, now)).toBe(true);
    expect(typingFresh(now - TYPING_TTL_MS, now)).toBe(false);
    expect(typingFresh(now - TYPING_TTL_MS - 1, now)).toBe(false);
    expect(typingFresh("nonsense", now)).toBe(false);
    expect(typingFresh(now + 5000, now)).toBe(false);
  });

  it("throttles from the first keystroke and then once per window", () => {
    expect(shouldSendTyping(0, 1_000_000)).toBe(true);
    expect(shouldSendTyping(1_000_000, 1_000_000 + TYPING_THROTTLE_MS - 1)).toBe(false);
    expect(shouldSendTyping(1_000_000, 1_000_000 + TYPING_THROTTLE_MS)).toBe(true);
  });

  it("does nothing at all without a client, a thread or an account", () => {
    expect(subscribeTyping("", "me", () => {}, fakeClient().client)).toEqual({ notify: expect.any(Function), stop: expect.any(Function) });
    const idle = subscribeTyping("t1", "me", () => {}, null);
    expect(() => { idle.notify(); idle.stop(); }).not.toThrow();
  });

  it("stops listening and sending once the thread closes", () => {
    const f = fakeClient();
    const handle = subscribeTyping("t1", "me", () => {}, f.client);
    handle.stop();
    expect(f.removed()).toBe(1);
    handle.notify();
    expect(f.sent).toHaveLength(0);
  });
});

describe("typing is wired into the conversation, not into the inbox list", () => {
  const jsx = readFileSync("src/pages/PrivateChat/PrivateChat.jsx", "utf8");
  const css = readFileSync("src/pages/PrivateChat/conversation.css", "utf8");

  it("subscribes per thread and clears the state when the thread closes", () => {
    expect(jsx).toContain("subscribeTyping(id, userId,");
    expect(jsx).toContain("setPeerTyping(false); handle.stop();");
  });

  it("sends a hint while typing and shows the other side's line in the header", () => {
    expect(jsx).toContain("typing.current?.notify();");
    expect(jsx).toContain('peerTyping?<span className="pc-typing">');
    expect(css).toContain(".pc-typing");
  });
});
