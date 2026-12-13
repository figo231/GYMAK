// Who owns the device-local data.
//
// Rows written before photos and snapshots were separated by account have no
// owner. Nothing ever assigns them an owner: no automatic pass, no claim button.
// Such a row stays stored, unchanged and invisible to every account. Nothing in
// this module deletes, merges or rewrites a row.
export const OWNER_KEY = "gymak_local_data_owner_v1";
// Rows written while nobody was signed in belong to the device, not to an account.
export const DEVICE = "device";

function store(storage) {
  if (storage) return storage;
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; }
}

/** The account bound to this device, or null when nobody has signed in yet. */
export function currentOwner(storage) {
  const s = store(storage);
  if (!s) return null;
  try {
    const v = s.getItem(OWNER_KEY);
    // "ambiguous_legacy_owner" means more than one account was migrated into
    // the same local data; it is not an account id and never matches a session.
    return v && v !== "ambiguous_legacy_owner" ? v : null;
  } catch { return null; }
}
