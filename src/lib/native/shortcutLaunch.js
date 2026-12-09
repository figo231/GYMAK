// Launcher long-press shortcuts.
//
// The native side only records which screen was asked for (see
// GymakShortcutPlugin.java). This module turns that id into a route, clears the
// record so it is consumed exactly once, and navigates. Everything here is
// best-effort: a missing or broken bridge must never block app startup, and an
// unknown id must never navigate anywhere.

export const SHORTCUT_ROUTES = Object.freeze({
  today: "/",
  exercises: "/exercises",
  food: "/food",
  stats: "/stats",
});

/** Route for a shortcut id, or null when the id is unknown or malformed. */
export function shortcutRoute(id) {
  if (typeof id !== "string") return null;
  const key = id.trim();
  if (!key) return null;
  return Object.prototype.hasOwnProperty.call(SHORTCUT_ROUTES, key) ? SHORTCUT_ROUTES[key] : null;
}

/**
 * Read the pending shortcut and clear it. Returns the route, or null when there
 * is nothing pending, the id is unknown, or the bridge fails.
 */
export async function takePendingShortcut(plugin) {
  if (!plugin || typeof plugin.pending !== "function") return null;
  let id = null;
  try {
    const result = await plugin.pending();
    id = result && result.shortcut;
  } catch (e) {
    return null;
  }
  const route = shortcutRoute(id);
  if (!route) return null;
  try {
    if (typeof plugin.clear === "function") await plugin.clear();
  } catch (e) {
    /* the route is still valid; a leftover record only repeats one navigation */
  }
  return route;
}

async function defaultLoadPlugin() {
  const core = await import("@capacitor/core");
  const Capacitor = core && core.Capacitor;
  if (!Capacitor || !Capacitor.isNativePlatform || !Capacitor.isNativePlatform()) return null;
  return (Capacitor.Plugins && Capacitor.Plugins.GymakShortcut) || null;
}

/**
 * Route the pending shortcut now and again whenever the app comes back to the
 * foreground (a long-press on a running app lands in onNewIntent). Returns an
 * unsubscribe function. Off the native app this is a no-op.
 */
export function installShortcutLaunch({ navigate, loadPlugin = defaultLoadPlugin } = {}) {
  let stopped = false;
  let removeListener = null;
  if (typeof navigate !== "function") return () => {};

  const run = async () => {
    if (stopped) return;
    let plugin = null;
    try {
      plugin = await loadPlugin();
    } catch (e) {
      return;
    }
    const route = await takePendingShortcut(plugin);
    if (route && !stopped) navigate(route);
  };

  run();

  (async () => {
    try {
      const { App } = await import("@capacitor/app");
      if (stopped || !App || typeof App.addListener !== "function") return;
      const handle = await App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) run();
      });
      if (stopped) {
        try { handle && handle.remove && handle.remove(); } catch (e) { /* already gone */ }
        return;
      }
      removeListener = handle;
    } catch (e) {
      /* no native App plugin (web build): the initial run is all we need */
    }
  })();

  return () => {
    stopped = true;
    try { removeListener && removeListener.remove && removeListener.remove(); } catch (e) { /* already gone */ }
    removeListener = null;
  };
}
