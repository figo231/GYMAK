// A private note about energy and symptoms, kept on this device only, per account.
// It stores text the person wrote and shows it back to her. Nothing predicts a
// cycle, nothing changes a program, and nothing leaves the phone.
import { currentOwner, DEVICE } from "./localOwner";

const KEY = "gymak_women_note_v1:";
export const MAX_NOTE = 2000;

export function noteKey(owner) { return KEY + (owner || currentOwner() || DEVICE); }

export function loadNote(owner) {
  try { return String(localStorage.getItem(noteKey(owner)) || ""); } catch { return ""; }
}

/** Returns the saved text, or null when the device refused the write. */
export function saveNote(text, owner) {
  const value = String(text || "").slice(0, MAX_NOTE);
  try { localStorage.setItem(noteKey(owner), value); return value; } catch { return null; }
}

export function clearNote(owner) {
  try { localStorage.removeItem(noteKey(owner)); return true; } catch { return false; }
}
