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

// supabase/functions/_shared/pushEligibility.ts
async function pushAllowed(db, token, category) {
  const { data: device, error } = await db.from("push_tokens").select("user_id,is_active").eq("token", token).maybeSingle();
  if (error) throw Error("push_device_check_failed");
  if (!(device == null ? void 0 : device.is_active) || !device.user_id) return false;
  const { data: prefs, error: e } = await db.from("push_preferences").select("category,enabled").eq("user_id", device.user_id).in("category", ["master", category]);
  if (e) throw Error("push_preference_check_failed");
  return !(prefs || []).some((p) => p.enabled === false);
}
async function queuedBroadcastAllowed(db, id) {
  const { data, error } = await db.from("notifications").select("status").eq("id", id).maybeSingle();
  if (error) throw Error("notification_status_check_failed");
  return (data == null ? void 0 : data.status) === "sending";
}

// supabase/functions/_shared/fcmClient.ts
var cachedAccessToken = null;
function base64url(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function pemToArrayBuffer(pem) {
  const b64 = pem.replace("-----BEGIN PRIVATE KEY-----", "").replace("-----END PRIVATE KEY-----", "").replace(/\s+/g, "");
  const raw = atob(b64);
  const buf = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
  return buf.buffer;
}
async function signJwt(serviceAccount) {
  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1e3);
  const claimSet = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  };
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claimSet))}`;
  const keyData = pemToArrayBuffer(serviceAccount.private_key);
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(unsigned)
  );
  return `${unsigned}.${base64url(signature)}`;
}
function getServiceAccount() {
  const raw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT secret is not set");
  return JSON.parse(raw);
}
async function getAccessToken() {
  const now = Date.now();
  if (cachedAccessToken && cachedAccessToken.expiresAt - 6e4 > now) {
    return cachedAccessToken.token;
  }
  const serviceAccount = getServiceAccount();
  const assertion = await signJwt(serviceAccount);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(1e4),
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`FCM OAuth2 token exchange failed: ${res.status} ${text}`);
  }
  const json = await res.json();
  cachedAccessToken = { token: json.access_token, expiresAt: now + json.expires_in * 1e3 };
  return cachedAccessToken.token;
}
function buildMessageBody(target, payload) {
  return {
    message: {
      ...target,
      notification: {
        title: payload.title,
        body: payload.body,
        ...payload.imageUrl ? { image: payload.imageUrl } : {}
      },
      data: {
        notification_id: payload.notificationId,
        ...payload.ownerUserId ? { owner_delivery_id: payload.notificationId, owner_user_id: payload.ownerUserId } : {},
        ...payload.deepLink ? { deep_link: payload.deepLink } : {}
      },
      android: {
        priority: payload.priority === "high" ? "high" : "normal",
        ...payload.ttlSeconds != null ? { ttl: `${payload.ttlSeconds}s` } : {},
        ...payload.collapseKey ? { collapse_key: payload.collapseKey } : {}
      }
    }
  };
}
async function send(target, payload) {
  var _a, _b, _c, _d;
  const serviceAccount = getServiceAccount();
  const accessToken = await getAccessToken();
  const url = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`;
  if ("token" in target && !await pushAllowed(getServiceClient(), target.token, payload.category || "announcement")) return { ok: false, errorCode: "PREFERENCE_DISABLED", retryable: false };
  if (payload.queuedBroadcast && !await queuedBroadcastAllowed(getServiceClient(), payload.notificationId)) return { ok: false, errorCode: "NOTIFICATION_CANCELED", retryable: false };
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8"
    },
    signal: AbortSignal.timeout(1e4),
    body: JSON.stringify(buildMessageBody(target, payload))
  });
  if (res.ok) {
    const json = await res.json();
    return { ok: true, messageId: json.name ?? "" };
  }
  const errJson = await res.json().catch(() => ({}));
  const errorCode = ((_c = (_b = (_a = errJson == null ? void 0 : errJson.error) == null ? void 0 : _a.details) == null ? void 0 : _b[0]) == null ? void 0 : _c.errorCode) ?? ((_d = errJson == null ? void 0 : errJson.error) == null ? void 0 : _d.status) ?? String(res.status);
  const permanentCodes = ["UNREGISTERED", "INVALID_ARGUMENT", "SENDER_ID_MISMATCH"];
  const retryable = !permanentCodes.includes(errorCode);
  return { ok: false, errorCode, retryable };
}
async function sendToDeviceToken(token, payload) {
  if (!await pushAllowed(getServiceClient(), token, payload.category || "announcement")) return { ok: false, errorCode: "PREFERENCE_DISABLED", retryable: false };
  return send({ token }, payload);
}

// supabase/functions/dispatch-batch/index.ts
var BATCH_SIZE = 5;
var RETRY_BACKOFF_MINUTES = [1, 5, 30, 120];
var MAX_RETRIES = RETRY_BACKOFF_MINUTES.length;
async function persist(query) {
  const result = await query;
  if (result.error) throw result.error;
  return result;
}
Deno.serve(async (req) => {
  const authHeader = req.headers.get("Authorization") ?? "";
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const expected = `Bearer ${secret}`;
  const serviceClient = getServiceClient();
  if (req.method !== "POST" || !await cronAuthorized(req, serviceClient) && (!secret || authHeader !== expected)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const { data: pendingRows, error: pendingError } = await serviceClient.rpc("next_broadcast_notification_v1");
  const pendingNotification = pendingRows == null ? void 0 : pendingRows[0];
  if (pendingError) throw pendingError;
  if (!pendingNotification) {
    return new Response(JSON.stringify({ ok: true, processed: 0 }), { status: 200 });
  }
  const { data: claimed, error: claimError } = await serviceClient.rpc("claim_pending_deliveries", {
    p_notification_id: pendingNotification.id,
    p_batch_size: BATCH_SIZE
  });
  if (claimError) {
    return new Response(JSON.stringify({ error: claimError.message }), { status: 500 });
  }
  if (!claimed || claimed.length === 0) {
    const { count, error: countError } = await serviceClient.from("notification_deliveries").select("id", { count: "exact", head: true }).eq("notification_id", pendingNotification.id).in("status", ["pending", "dispatching", "failed_temporary"]);
    if (countError) throw countError;
    if (count === 0) {
      const { count: failed, error: failureError } = await serviceClient.from("notification_deliveries").select("id", { count: "exact", head: true }).eq("notification_id", pendingNotification.id).in("status", ["failed_permanent", "invalid_token", "outcome_unknown"]);
      if (failureError) throw failureError;
      await persist(serviceClient.from("notifications").update({ status: failed ? "failed" : "sent" }).eq("id", pendingNotification.id).eq("status", "sending"));
    }
    return new Response(JSON.stringify({ ok: true, processed: 0 }), { status: 200 });
  }
  const tokenIds = claimed.map((d) => d.token_id);
  const { data: tokenRows, error: tokenError } = await serviceClient.from("push_tokens").select("id, token").in("id", tokenIds);
  if (tokenError) throw tokenError;
  const tokenById = new Map((tokenRows ?? []).map((t) => [t.id, t.token]));
  let sentCount = 0;
  let failedCount = 0;
  for (const delivery of claimed) {
    const deviceToken = tokenById.get(delivery.token_id);
    if (!deviceToken) {
      await persist(serviceClient.from("notification_deliveries").update({ status: "failed_permanent", error_code: "token row missing" }).eq("id", delivery.id));
      failedCount++;
      continue;
    }
    let result;
    try {
      result = await sendToDeviceToken(deviceToken, {
        queuedBroadcast: true,
        category: pendingNotification.category,
        title: pendingNotification.title,
        body: pendingNotification.body,
        imageUrl: pendingNotification.image_url,
        deepLink: pendingNotification.deep_link,
        notificationId: pendingNotification.id,
        priority: pendingNotification.priority
      });
    } catch {
      const { error: unknownError } = await persist(serviceClient.from("notification_deliveries").update({ status: "outcome_unknown", error_code: "provider_outcome_unknown" }).eq("id", delivery.id));
      if (unknownError) throw unknownError;
      failedCount++;
      continue;
    }
    if (result.ok) {
      await persist(serviceClient.from("notification_deliveries").update({ status: "sent", error_code: null }).eq("id", delivery.id));
      sentCount++;
      continue;
    }
    if (result.errorCode === "UNREGISTERED" || result.errorCode === "INVALID_ARGUMENT") {
      await persist(serviceClient.from("notification_deliveries").update({ status: "invalid_token", error_code: result.errorCode }).eq("id", delivery.id));
      await persist(serviceClient.from("push_tokens").update({ is_active: false }).eq("id", delivery.token_id));
      failedCount++;
      continue;
    }
    const nextRetryCount = (Number(delivery.attempts) || 0) + 1;
    if (result.retryable && nextRetryCount <= MAX_RETRIES) {
      const backoffMinutes = RETRY_BACKOFF_MINUTES[nextRetryCount - 1];
      const nextRetryAt = new Date(Date.now() + backoffMinutes * 6e4).toISOString();
      await persist(serviceClient.from("notification_deliveries").update({
        status: "failed_temporary",
        attempts: nextRetryCount,
        next_retry_at: nextRetryAt,
        error_code: result.errorCode
      }).eq("id", delivery.id));
    } else {
      await persist(serviceClient.from("notification_deliveries").update({ status: "failed_permanent", attempts: nextRetryCount, error_code: result.errorCode }).eq("id", delivery.id));
    }
    failedCount++;
  }
  return new Response(
    JSON.stringify({ ok: true, notificationId: pendingNotification.id, processed: claimed.length, sentCount, failedCount }),
    { status: 200 }
  );
});
