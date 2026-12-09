package com.gymak.app;

import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/**
 * Receives the numbers the web app wants on the home-screen widget and stores
 * them for GymakWidgetProvider. The payload is two short display strings plus
 * the time they were written; no health data, no identifiers.
 */
@CapacitorPlugin(name = "GymakWidget")
public class GymakWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String primary = call.getString("primary", "");
        String secondary = call.getString("secondary", "");
        Long updatedAt = call.getLong("updatedAt", 0L);
        try {
            JSONObject row = new JSONObject();
            row.put("primary", primary == null ? "" : primary);
            row.put("secondary", secondary == null ? "" : secondary);
            row.put("updatedAt", updatedAt == null ? 0L : updatedAt.longValue());
            getContext().getSharedPreferences(GymakWidgetProvider.PREF, Context.MODE_PRIVATE)
                .edit()
                .putString(GymakWidgetProvider.KEY, row.toString())
                .apply();
        } catch (Exception e) {
            call.reject("widget_payload_invalid");
            return;
        }
        GymakWidgetProvider.refresh(getContext());
        JSObject result = new JSObject();
        result.put("saved", true);
        call.resolve(result);
    }
}
