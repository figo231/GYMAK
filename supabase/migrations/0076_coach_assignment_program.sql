-- 0076_coach_assignment_program.sql
-- A coach-authored program can now travel with the assignment.
-- A custom program is built on the coach's own device, so program_id alone
-- pointed at nothing on the trainee's side. The coach's app now also writes a
-- copy of the program body into this column, and the trainee's app imports that
-- copy once, locally.
-- Built-in programs keep sending only program_id, exactly as before.
-- Requires 0019. Safe to re-run.

alter table public.coach_assignments add column if not exists program jsonb;

-- The body is a snapshot of the program at send time:
--   { "name": text, "days": [ { "title": text, "exerciseIds": [text], "plan": { id: {sets, reps} } } ] }
-- Keep the row small and the shape predictable. The app sanitises the body
-- before writing it; this is the database's own backstop.
alter table public.coach_assignments drop constraint if exists coach_assignments_program_shape;
alter table public.coach_assignments add constraint coach_assignments_program_shape check (
  case
    when program is null then true
    when jsonb_typeof(program) <> 'object' then false
    when pg_column_size(program) > 20000 then false
    when not (program ? 'name') or jsonb_typeof(program -> 'name') <> 'string' then false
    when not (program ? 'days') or jsonb_typeof(program -> 'days') <> 'array' then false
    else jsonb_array_length(program -> 'days') between 1 and 7
  end
);

comment on column public.coach_assignments.program is
  'Snapshot of a coach-authored custom program at send time; null for built-in programs. The trainee imports it into their own device.';

-- No policy change: 0019 already lets a coach insert their own row (coach_id =
-- auth.uid() and an active link) and lets either side read the row. The new
-- column rides on those same row-level checks, and update stays revoked.

notify pgrst, 'reload schema';
