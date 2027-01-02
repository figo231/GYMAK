// supabase/functions/_shared/rateLimit.ts
import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_SENDS_PER_WINDOW = 20;

function currentWindowStart(): string {
  const now = Date.now();
  const windowStartMs = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  return new Date(windowStartMs).toISOString();
}

/**
 * Checks and atomically increments the admin's send counter for the
 * current hourly window. Returns { allowed: false } without incrementing
 * if the admin has already hit the limit.
 */
export async function checkAndIncrementRateLimit(
  serviceClient: SupabaseClient,
  adminId: string
): Promise<{ allowed: boolean; count: number; limit: number }> {
  const windowStart = currentWindowStart();

  // One statement does the check and the increment, so two parallel sends
  // cannot both read the same counter and both pass. The row only moves when
  // the window still has room; no returned row means the limit is used up.
  const { data, error } = await serviceClient.rpc("consume_admin_send_quota", {
    p_admin: adminId,
    p_limit: MAX_SENDS_PER_WINDOW,
    p_window: windowStart,
  });
  if (error) throw new Error(`rate limit check failed: ${error.message}`);

  const row = Array.isArray(data) ? data[0] : data;
  const count = Number(row?.send_count ?? 0);
  return { allowed: row?.allowed === true, count, limit: MAX_SENDS_PER_WINDOW };
}
