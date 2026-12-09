import { describe, expect, it, vi } from "vitest";
import { SHORTCUT_ROUTES, installShortcutLaunch, shortcutRoute, takePendingShortcut } from "../src/lib/native/shortcutLaunch";

describe("launcher shortcuts", () => {
  it("maps every shortcut the launcher can send to a real route", () => {
    expect(SHORTCUT_ROUTES).toEqual({ today: "/", exercises: "/exercises", food: "/food", stats: "/stats" });
    expect(shortcutRoute("today")).toBe("/");
    expect(shortcutRoute("exercises")).toBe("/exercises");
    expect(shortcutRoute("food")).toBe("/food");
    expect(shortcutRoute("stats")).toBe("/stats");
  });

  it("never invents a route for an unknown or malformed id", () => {
    expect(shortcutRoute("owner-panel")).toBe(null);
    expect(shortcutRoute("")).toBe(null);
    expect(shortcutRoute("   ")).toBe(null);
    expect(shortcutRoute(null)).toBe(null);
    expect(shortcutRoute(undefined)).toBe(null);
    expect(shortcutRoute(7)).toBe(null);
    expect(shortcutRoute("toString")).toBe(null);
  });

  it("consumes a pending shortcut exactly once", async () => {
    const plugin = { pending: vi.fn(async () => ({ shortcut: "food" })), clear: vi.fn(async () => {}) };
    await expect(takePendingShortcut(plugin)).resolves.toBe("/food");
    expect(plugin.clear).toHaveBeenCalledTimes(1);
  });

  it("leaves the record alone when nothing is pending", async () => {
    const plugin = { pending: vi.fn(async () => ({ shortcut: null })), clear: vi.fn(async () => {}) };
    await expect(takePendingShortcut(plugin)).resolves.toBe(null);
    expect(plugin.clear).not.toHaveBeenCalled();
  });

  it("clears an unknown id instead of navigating with it", async () => {
    const plugin = { pending: vi.fn(async () => ({ shortcut: "nope" })), clear: vi.fn(async () => {}) };
    await expect(takePendingShortcut(plugin)).resolves.toBe(null);
    expect(plugin.clear).not.toHaveBeenCalled();
  });

  it("survives a broken bridge and a missing plugin", async () => {
    const broken = { pending: vi.fn(async () => { throw new Error("bridge_gone"); }), clear: vi.fn() };
    await expect(takePendingShortcut(broken)).resolves.toBe(null);
    await expect(takePendingShortcut(null)).resolves.toBe(null);
    await expect(takePendingShortcut({})).resolves.toBe(null);
  });

  it("still navigates when clearing the record fails", async () => {
    const plugin = { pending: vi.fn(async () => ({ shortcut: "stats" })), clear: vi.fn(async () => { throw new Error("io"); }) };
    await expect(takePendingShortcut(plugin)).resolves.toBe("/stats");
  });

  it("routes a pending shortcut on install", async () => {
    const navigate = vi.fn();
    const loadPlugin = async () => ({ pending: async () => ({ shortcut: "exercises" }), clear: async () => {} });
    const stop = installShortcutLaunch({ navigate, loadPlugin });
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith("/exercises"));
    expect(navigate).toHaveBeenCalledTimes(1);
    stop();
  });

  it("does nothing off the native app, and stops after unsubscribe", async () => {
    const navigate = vi.fn();
    const loadPlugin = vi.fn(async () => null);
    const stop = installShortcutLaunch({ navigate, loadPlugin });
    await vi.waitFor(() => expect(loadPlugin).toHaveBeenCalled());
    expect(navigate).not.toHaveBeenCalled();
    stop();
    const late = vi.fn();
    installShortcutLaunch({ navigate: late, loadPlugin: async () => ({ pending: async () => ({ shortcut: "food" }), clear: async () => {} }) })();
    await new Promise((r) => setTimeout(r, 10));
    expect(late).not.toHaveBeenCalled();
  });
});
