-- 0084_exercise_hidden_ids.sql
-- Personal exercise library: the exercises a user hid from their own list.
-- Hiding is a view preference, not a delete, so the ids live beside the
-- favourites on the same row (one row per user, last-write-wins by updated_ms).
-- Read and written by src/lib/sync/domains.js pushFavorites / pullFavorites.
-- Additive only: no existing column or row is changed, and the default gives
-- every current row an empty list.

alter table public.exercise_favorites
  add column if not exists hidden_ids text[] not null default '{}'::text[];

comment on column public.exercise_favorites.hidden_ids is
  'Exercise ids this user hid from their library. Restorable; never a delete.';

-- Same cap the client enforces (500 ids, each a normal exercise id).
alter table public.exercise_favorites
  drop constraint if exists exercise_favorites_hidden_ids_max;
alter table public.exercise_favorites
  add constraint exercise_favorites_hidden_ids_max
  check (coalesce(array_length(hidden_ids, 1), 0) <= 500);

-- Row level security is unchanged: 0021 already limits every row to its owner,
-- and a new column inherits the table's policies.
