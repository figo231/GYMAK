package com.gymak.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Home-screen widget.
 *
 * It shows whatever the app last wrote into SharedPreferences, plus the time of
 * that write. It never computes anything itself and never claims to be live: if
 * the numbers are hours old, the "last updated" line says so.
 */
public class GymakWidgetProvider extends AppWidgetProvider {

    static final String PREF = "gymak_widget";
    static final String KEY = "payload";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    /** Redraws every placed widget. Called by the plugin after the app writes. */
    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, GymakWidgetProvider.class));
        if (ids == null || ids.length == 0) return;
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    private static RemoteViews build(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_gymak);
        SharedPreferences prefs = context.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY, null);
        String primary = context.getString(R.string.widget_empty_primary);
        String secondary = context.getString(R.string.widget_empty_secondary);
        String updated = context.getString(R.string.widget_updated_never);

        if (raw != null) {
            try {
                JSONObject row = new JSONObject(raw);
                String p = row.optString("primary", null);
                String s = row.optString("secondary", null);
                long at = row.optLong("updatedAt", 0L);
                if (p != null && !p.isEmpty()) primary = p;
                if (s != null && !s.isEmpty()) secondary = s;
                if (at > 0L) {
                    SimpleDateFormat fmt = new SimpleDateFormat("h:mm a", new Locale("ar"));
                    updated = context.getString(R.string.widget_updated_at, fmt.format(new Date(at)));
                }
            } catch (Exception ignored) {
                /* keep the empty-state text rather than showing a half-parsed row */
            }
        }

        views.setTextViewText(R.id.widget_primary, primary);
        views.setTextViewText(R.id.widget_secondary, secondary);
        views.setTextViewText(R.id.widget_updated, updated);

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(
            context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (tap != null) views.setOnClickPendingIntent(R.id.widget_primary, tap);
        return views;
    }
}
