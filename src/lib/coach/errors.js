// Messages we raise ourselves in coachApi are already Arabic and meant for the
// user ("إيميل غير صحيح", "مينفعش تدعو نفسك", "الدعوة دي اتبعتت قبل كده").
// Anything else (network, Postgres, auth) is technical English and must never
// reach a toast as-is, so it falls back to a plain "try again" line.
export function userFacingError(error, fallback) {
  const message = typeof error?.message === "string" ? error.message.trim() : "";
  return message && /[\u0600-\u06FF]/.test(message) ? message : fallback;
}
