// supabase/functions/_shared/cronAuth.ts
async function cronAuthorized(req, client) {
  const supplied = req.headers.get("x-cron-secret") ?? "";
  if (!supplied) return false;
  const env = Deno.env.get("CRON_DISPATCH_SECRET") ?? "";
  if (env && supplied.length === env.length) {
    let diff = 0;
    for (let i = 0; i < env.length; i++) diff |= env.charCodeAt(i) ^ supplied.charCodeAt(i);
    if (diff === 0) return true;
  }
  const { data, error } = await client.rpc("cron_secret_ok_v1", { p_secret: supplied });
  return !error && data === true;
}

// supabase/functions/_shared/verifyAdmin.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
function getServiceClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, serviceRoleKey, { auth: { persistSession: false } });
}

// supabase/functions/dispatch-scheduled/index.ts
var BATCH_INSERT_SIZE = 500;
Deno.serve(async (req) => {
  var _a, _b, _c;
  const authHeader = req.headers.get("Authorization") ?? "";
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const expected = `Bearer ${secret}`;
  const serviceClient = getServiceClient();
  if (req.method !== "POST" || !await cronAuthorized(req, serviceClient) && (!secret || authHeader !== expected)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const { data: due, error } = await serviceClient.from("notifications").select("*").eq("status", "scheduled").lte("scheduled_at", (/* @__PURE__ */ new Date()).toISOString());
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  if (!due || due.length === 0) return new Response(JSON.stringify({ ok: true, processed: 0 }), { status: 200 });
  let processed = 0;
  for (const notification of due) {
    const { data: claim, error: claimError } = await serviceClient.from("notifications").update({ status: "sending" }).eq("id", notification.id).eq("status", "scheduled").select("id");
    if (claimError) return Response.json({ error: "claim_failed" }, { status: 500 });
    if (!(claim == null ? void 0 : claim.length)) continue;
    try {
      if (notification.audience_type === "everyone" || notification.audience_type === "topic") {
        const topicName = notification.audience_type === "everyone" ? "all_users" : (_a = notification.audience_ref) == null ? void 0 : _a.topic;
        if (topicName !== "all_users") throw Error("TOPIC_PREFERENCES_UNSUPPORTED");
        const { error: queueError } = await serviceClient.rpc("enqueue_broadcast_devices_v1", { p_notification: notification.id });
        if (queueError) throw queueError;
        processed++;
        continue;
      }
      let userIds = [];
      if (notification.audience_type === "single_user" || notification.audience_type === "test_device") {
        userIds = [(_b = notification.audience_ref) == null ? void 0 : _b.user_id].filter(Boolean);
      } else if (notification.audience_type === "selected_users") {
        userIds = Array.isArray((_c = notification.audience_ref) == null ? void 0 : _c.user_ids) ? notification.audience_ref.user_ids : [];
      }
      if (userIds.length === 0) {
        await serviceClient.from("notifications").update({ status: "failed" }).eq("id", notification.id);
        processed++;
        continue;
      }
      const { data: preferenceRows } = await serviceClient.from("push_preferences").select("user_id").eq("category", notification.category).eq("enabled", false).in("user_id", userIds);
      const optedOut = new Set((preferenceRows ?? []).map((r) => r.user_id));
      const { data: tokenRows, error: tokenError } = await serviceClient.from("push_tokens").select("id, user_id").in("user_id", userIds).eq("is_active", true);
      if (tokenError) throw tokenError;
      const targetTokens = (tokenRows ?? []).filter((t) => !optedOut.has(t.user_id));
      for (let i = 0; i < targetTokens.length; i += BATCH_INSERT_SIZE) {
        const chunk = targetTokens.slice(i, i + BATCH_INSERT_SIZE).map((t) => ({
          notification_id: notification.id,
          token_id: t.id,
          status: "pending"
        }));
        const { error: insertError } = await serviceClient.from("notification_deliveries").upsert(chunk, {
          onConflict: "notification_id,token_id",
          ignoreDuplicates: true
        });
        if (insertError) throw insertError;
      }
      await serviceClient.from("notifications").update({ status: targetTokens.length ? "sending" : "sent" }).eq("id", notification.id);
      processed++;
    } catch {
      await serviceClient.from("notifications").update({ status: "failed" }).eq("id", notification.id);
    }
  }
  return new Response(JSON.stringify({ ok: true, processed }), { status: 200 });
});
