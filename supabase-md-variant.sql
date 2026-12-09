-- md_variant: which site design produced a lead / visit.  'new' = this Astro site (it sends it explicitly).
-- 'old' = the old React site: it sends nothing, so the column DEFAULT 'old' labels its rows without touching its code.
-- Existing rows are back-filled to 'old' (everything before the split came from the old site).
-- Run once in the Supabase SQL editor. Safe to re-run. Until a table has the column, the new site's insertRow()
-- retries without it, so no lead is ever lost -- but run this BEFORE raising the traffic split.

alter table public.career_mentor        add column if not exists md_variant text not null default 'old';
alter table public.demo_cloud           add column if not exists md_variant text not null default 'old';
alter table public.demo_devops          add column if not exists md_variant text not null default 'old';
alter table public.demo_genai           add column if not exists md_variant text not null default 'old';
alter table public.download_curriculum  add column if not exists md_variant text not null default 'old';
alter table public.free_consultation    add column if not exists md_variant text not null default 'old';
alter table public.google_adpage        add column if not exists md_variant text not null default 'old';

-- Tracker events already carry md_variant inside metadata (no change to track_batch needed).
-- Sessions per variant (variant = the one on the session's first page_view):
create or replace view public.v_variant_sessions as
select
    s.session_id, s.visitor_id, s.started_at, s.landing_path, s.device_type,
    coalesce(
        (select e.metadata->>'md_variant' from public.tracking_events e
          where e.session_id = s.session_id and e.event_type = 'page_view'
          order by e.occurred_at limit 1),
        'old') as md_variant
from public.tracking_sessions s;
revoke all on public.v_variant_sessions from anon, authenticated;

-- Lead conversion per variant (unique visitors who submitted a form / all visitors):
--   select md_variant, count(distinct visitor_id) visitors from v_variant_sessions group by 1;
--   select md_variant, count(distinct visitor_id) leaders
--     from tracking_events e join v_variant_sessions v using (session_id)
--    where e.event_type = 'form_submit' and e.element <> 'thank_you' group by 1;
-- Leads per variant in any table:  select coalesce(md_variant,'old'), count(*) from demo_cloud group by 1;
