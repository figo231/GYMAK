package com.gymak.app;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Carries a launcher long-press shortcut into the web app.
 *
 * The shortcut only names a screen ("today", "exercises", "food", "stats").
 * Nothing else is stored, and the entry is removed the moment the web app has
 * read it, so a tap is consumed exactly once: a later launch must not jump to a
 * screen the person did not ask for this time.
 */
@CapacitorPlugin(name = "GymakShortcut")
public class GymakShortcutPlugin extends Plugin {

    static final String PREF = "gymak_shortcut";
    static final String KEY = "pending";
    static final String EXTRA = "gymak_shortcut";

    /** Called from MainActivity before the bridge exists, so it takes a Context. */
    static synchronized void record(Context context, Intent intent) {
        if (context == null || intent == null) return;
        Bundle extras = intent.getExtras();
        if (extras == null) return;
        String id = extras.getString(EXTRA);
        if (id == null || id.trim().isEmpty()) return;
        context.getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY, id.trim())
            .apply();
    }

    @PluginMethod
    public void pending(PluginCall call) {
        JSObject result = new JSObject();
        String id = getContext().getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(KEY, null);
        result.put("shortcut", id);
        call.resolve(result);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        getContext().getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY)
            .apply();
        call.resolve();
    }
}
