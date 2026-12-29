-- Arena and Radiant Hunt weeks change on Monday at 05:00 server time, and each
-- server has its own clock. The boards used Sunday 20:00 UTC, which is Monday
-- 05:00 in Japan only. This moves them to Monday 05:00 on the Europe server
-- (05:00 UTC). Hunters can still add runs to a week that is over.
--
-- Seasons, Apex Challenge and Monster Challenge keep their times: the game gives
-- those as one moment for every server.
-- Safe to run twice. Boards changed in the admin panel are left alone.

UPDATE public.run_boards
SET starts_at = starts_at + interval '9 hours',
    ends_at   = ends_at + interval '9 hours'
WHERE mode IN ('arena', 'radiant')
  AND NOT locked
  AND extract(isodow FROM starts_at AT TIME ZONE 'UTC') = 7
  AND (starts_at AT TIME ZONE 'UTC')::time = '20:00'
  AND (ends_at AT TIME ZONE 'UTC')::time = '20:00';
