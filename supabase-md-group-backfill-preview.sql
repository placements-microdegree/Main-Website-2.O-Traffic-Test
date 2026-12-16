-- READ-ONLY preview for backfilling md_group on lead rows. Nothing here changes data.
-- Run in the Supabase SQL editor, ONE query at a time (select the query, then Run).
-- Returns counts only: no names, emails or phone numbers are selected.


-- =====================================================================
-- QUERY 1: how many rows have no md_group?
-- "since_split" = created after the first tracking event that carried md_group.
-- =====================================================================
with split as (
    select min(occurred_at) as started_at from public.tracking_events where metadata ? 'md_group'
),
leads as (
              select 'google_adpage'       as tbl, created_at, md_group, md_variant from public.google_adpage
    union all select 'demo_cloud',                 created_at, md_group, md_variant from public.demo_cloud
    union all select 'demo_devops',                created_at, md_group, md_variant from public.demo_devops
    union all select 'demo_genai',                 created_at, md_group, md_variant from public.demo_genai
    union all select 'career_mentor',              created_at, md_group, md_variant from public.career_mentor
    union all select 'free_consultation',          created_at, md_group, md_variant from public.free_consultation
    union all select 'download_curriculum',        created_at, md_group, md_variant from public.download_curriculum
)
select
    l.tbl,
    s.started_at                                                                          as split_started_at,
    count(*)                                                                              as all_rows,
    count(*) filter (where l.md_group is null)                                            as null_all_time,
    count(*) filter (where l.md_group is null and l.created_at >= s.started_at)           as null_since_split,
    count(*) filter (where l.md_group is null and l.created_at >= s.started_at
                       and l.md_variant = 'new')                                          as null_since_split_new_variant
from leads l
cross join split s
group by l.tbl, s.started_at
order by l.tbl;


-- =====================================================================
-- QUERY 2: match preview. How many NULL rows could be filled, and with what?
--
-- Only forms that redirect to their own thank-you page can be matched:
--   google_adpage -> /thankyou5, demo_cloud -> /demovideo1,
--   demo_devops -> /demovideo2, demo_genai -> /demovideo3
-- A lead is "fillable" only if exactly one session viewed that page from 10s before
-- to 60s after the lead was saved, that session matches no other lead, and it has one group.
-- career_mentor, free_consultation, download_curriculum have no thank-you page: not matchable.
-- =====================================================================
with split as (
    select min(occurred_at) as started_at from public.tracking_events where metadata ? 'md_group'
),
leads as (
              select 'google_adpage' as tbl, '/thankyou5'  as path, id, created_at, md_group, md_variant from public.google_adpage
    union all select 'demo_cloud',           '/demovideo1',         id, created_at, md_group, md_variant from public.demo_cloud
    union all select 'demo_devops',          '/demovideo2',         id, created_at, md_group, md_variant from public.demo_devops
    union all select 'demo_genai',           '/demovideo3',         id, created_at, md_group, md_variant from public.demo_genai
),
todo as (
    select l.tbl, l.path, l.id, l.created_at
    from leads l
    cross join split s
    where l.md_group is null
      and l.md_variant is distinct from 'new'
      and l.created_at >= s.started_at
),
pairs as (
    select t.tbl, t.id, e.session_id, e.metadata->>'md_group' as grp
    from todo t
    join public.tracking_events e
      on e.event_type = 'page_view'
     and rtrim(e.path, '/') = t.path
     and e.occurred_at between t.created_at - interval '10 seconds'
                           and t.created_at + interval '60 seconds'
),
claims as (
    select session_id, count(distinct id) as lead_count from pairs group by session_id
),
per_lead as (
    select
        p.tbl, p.id,
        count(distinct p.session_id) as sessions,
        max(c.lead_count)            as leads_on_session,
        count(distinct p.grp)        as groups,
        min(p.grp)                   as grp
    from pairs p
    join claims c using (session_id)
    group by p.tbl, p.id
)
select
    t.tbl,
    case
        when p.id is null           then '5 no matching page view'
        when p.sessions > 1         then '3 several sessions, ambiguous'
        when p.leads_on_session > 1 then '3 session matches several leads, ambiguous'
        when p.groups <> 1          then '4 session has no single group'
        when p.grp = 'new'          then '1 fillable: new'
        when p.grp = 'old'          then '2 fillable: old'
        else                             '4 session has no single group'
    end as result,
    count(*) as rows
from todo t
left join per_lead p on p.tbl = t.tbl and p.id = t.id
group by t.tbl, result
order by t.tbl, result;


-- =====================================================================
-- QUERY 3: elimination check, all 7 tables.
-- Old-site tracking events have md_group but no md_variant (new-site events have both).
-- If no new-group visitor was active on the OLD site from 30 min before to 1 min after a lead,
-- that lead can be treated as 'old'.
-- =====================================================================
with split as (
    select min(occurred_at) as started_at from public.tracking_events where metadata ? 'md_group'
),
leads as (
              select 'google_adpage' as tbl, id, created_at, md_group, md_variant from public.google_adpage
    union all select 'demo_cloud',           id, created_at, md_group, md_variant from public.demo_cloud
    union all select 'demo_devops',          id, created_at, md_group, md_variant from public.demo_devops
    union all select 'demo_genai',           id, created_at, md_group, md_variant from public.demo_genai
    union all select 'career_mentor',        id, created_at, md_group, md_variant from public.career_mentor
    union all select 'free_consultation',    id, created_at, md_group, md_variant from public.free_consultation
    union all select 'download_curriculum',  id, created_at, md_group, md_variant from public.download_curriculum
),
checked as (
    select
        l.tbl,
        exists (
            select 1 from public.tracking_events e
            where e.occurred_at between l.created_at - interval '30 minutes'
                                    and l.created_at + interval '1 minute'
              and e.metadata->>'md_group' = 'new'
              and not (e.metadata ? 'md_variant')
        ) as new_group_possible
    from leads l
    cross join split s
    where l.md_group is null
      and l.md_variant is distinct from 'new'
      and l.created_at >= s.started_at
)
select
    tbl,
    count(*) filter (where not new_group_possible) as can_be_old,
    count(*) filter (where new_group_possible)     as still_unknown
from checked
group by tbl
order by tbl;
