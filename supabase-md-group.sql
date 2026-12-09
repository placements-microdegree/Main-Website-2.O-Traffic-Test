-- md_group: the group the visitor was ASSIGNED to by the traffic splitter ('new' | 'old'), sticky for 30 days.
-- Unlike md_variant (which site served the page), md_group is also known on pinned pages (/blog, landing pages) and
-- on pages the new site doesn't have yet. REPORT ON md_group.  NULL = lead came from a form that doesn't send it yet
-- (old React site forms): report with  coalesce(md_group, md_variant).
-- Run once in the Supabase SQL editor (after supabase-md-variant.sql). Safe to re-run.

alter table public.career_mentor        add column if not exists md_group text;
alter table public.demo_cloud           add column if not exists md_group text;
alter table public.demo_devops          add column if not exists md_group text;
alter table public.demo_genai           add column if not exists md_group text;
alter table public.download_curriculum  add column if not exists md_group text;
alter table public.free_consultation    add column if not exists md_group text;
alter table public.google_adpage        add column if not exists md_group text;

-- Sessions per assigned group (first page_view in the session decides; events from pages that don't send it fall back to variant).
create or replace view public.v_variant_sessions as
select
    s.session_id, s.visitor_id, s.started_at, s.landing_path, s.device_type,
    coalesce(
        (select coalesce(e.metadata->>'md_group', e.metadata->>'md_variant') from public.tracking_events e
          where e.session_id = s.session_id and e.event_type = 'page_view'
          order by e.occurred_at limit 1),
        'old') as md_variant,
    coalesce(
        (select e.metadata->>'md_group' from public.tracking_events e
          where e.session_id = s.session_id and e.metadata ? 'md_group'
          order by e.occurred_at limit 1),
        (select e.metadata->>'md_variant' from public.tracking_events e
          where e.session_id = s.session_id and e.event_type = 'page_view'
          order by e.occurred_at limit 1),
        'old') as md_group
from public.tracking_sessions s;
revoke all on public.v_variant_sessions from anon, authenticated;

-- Examples:
--   Visitors per group:  select md_group, count(distinct visitor_id) from v_variant_sessions group by 1;
--   Leads per group (any table): select coalesce(md_group, md_variant) g, count(*) from demo_cloud group by 1;
