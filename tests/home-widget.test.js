import { describe, expect, it, vi } from "vitest";
import { installHomeWidget, pushWidget, widgetPayload } from "../src/lib/native/homeWidget";

describe("home-screen widget payload", () => {
  it("says what was eaten today when there is food logged", () => {
    const p = widgetPayload({ kcal: 1849.6, workoutLabel: "تمرين النهاردة متسجل", now: 1700000000000 });
    expect(p.primary).toBe("سجلت 1850 كالوري النهاردة");
    expect(p.secondary).toBe("تمرين النهاردة متسجل");
    expect(p.updatedAt).toBe(1700000000000);
  });

  it("never claims food that is not there", () => {
    expect(widgetPayload({ kcal: 0, now: 1 }).primary).toBe("لسه مسجلتش أكل النهاردة");
    expect(widgetPayload({ kcal: null, now: 1 }).primary).toBe("لسه مسجلتش أكل النهاردة");
    expect(widgetPayload({ kcal: -50, now: 1 }).primary).toBe("لسه مسجلتش أكل النهاردة");
    expect(widgetPayload({}).secondary).toBe("لسه مفيش تمرين النهاردة");
  });

  it("always carries the moment the numbers were written", () => {
    expect(widgetPayload({ kcal: 10, now: 1234 }).updatedAt).toBe(1234);
    expect(typeof widgetPayload({ kcal: 10 }).updatedAt).toBe("number");
  });

  it("sends the payload through the plugin and reports failure without throwing", async () => {
    const plugin = { update: vi.fn(async () => ({})) };
    await expect(pushWidget(plugin, widgetPayload({ kcal: 5, now: 1 }))).resolves.toBe(true);
    expect(plugin.update).toHaveBeenCalledTimes(1);
    const broken = { update: vi.fn(async () => { throw new Error("no_widget"); }) };
    await expect(pushWidget(broken, widgetPayload({ kcal: 5, now: 1 }))).resolves.toBe(false);
    await expect(pushWidget(null, widgetPayload({ kcal: 5, now: 1 }))).resolves.toBe(false);
  });

  it("pushes once on install and stops when unsubscribed", async () => {
    const update = vi.fn(async () => ({}));
    const stop = installHomeWidget({ loadPlugin: async () => ({ update }), throttleMs: 0, readKcal: () => 640, readWorkout: () => "تمرين النهاردة متسجل" });
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    const payload = update.mock.calls[0][0];
    expect(payload.primary).toBe("سجلت 640 كالوري النهاردة");
    expect(payload.secondary).toBe("تمرين النهاردة متسجل");
    expect(typeof payload.updatedAt).toBe("number");
    stop();
  });
});
