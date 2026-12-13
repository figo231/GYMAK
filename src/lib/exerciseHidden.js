// The user's hidden exercise list. Stored in the app state next to the
// favourites and synced with the account on the same row (see
// sync/domains.js pushFavorites / pullFavorites).
//
// Hidden is not deleted: the exercise stays in the library, in history and in
// any program that uses it, and it can always be restored from «المخفي».
// deletedExerciseIds is the other thing entirely: an exercise removed from the
// library, which applyProgram deliberately un-tombstones.
import Store from "./store/gymakStore";

export function getHiddenIds() {
  return new Set(Store.getHiddenExerciseIds());
}

export function isHidden(id) {
  return Store.isExerciseHidden(id);
}

export function setHidden(id, hidden) {
  Store.setExerciseHidden(id, hidden);
  return getHiddenIds();
}

export function hiddenCount() {
  return Store.getHiddenExerciseIds().length;
}
