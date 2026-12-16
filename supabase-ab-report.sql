-- READ-ONLY. Visitors and leads per A/B group since the split started. Returns counts only.
-- Leads are form submissions saved in Supabase (the 7 tables); Tally submissions are not included.
-- "unknown" = no record of the group.
with split as (
    select min(occurred_at) as started_at from public.tracking_events where metadata ? 'md_group'
),
visitors as (
    select
        e.visitor_id,
        case
            when bool_or(e.metadata->>'md_group' = 'new') then 'new'
            when bool_or(e.metadata->>'md_group' = 'old') then 'old'
            else 'unknown'
        end as grp
    from public.tracking_events e
    cross join split s
    where e.occurred_at >= s.started_at
      and e.host in ('www.microdegree.work', 'microdegree.work')
    group by e.visitor_id
),
leads as (
              select 'google_adpage' as tbl, phone, created_at, md_group, md_variant from public.google_adpage
    union all select 'demo_cloud',           phone, created_at, md_group, md_variant from public.demo_cloud
    union all select 'demo_devops',          phone, created_at, md_group, md_variant from public.demo_devops
    union all select 'demo_genai',           phone, created_at, md_group, md_variant from public.demo_genai
    union all select 'career_mentor',        phone, created_at, md_group, md_variant from public.career_mentor
    union all select 'free_consultation',    phone, created_at, md_group, md_variant from public.free_consultation
    union all select 'download_curriculum',  phone, created_at, md_group, md_variant from public.download_curriculum
),
grouped as (
    select
        l.tbl,
        l.phone,
        coalesce(l.md_group, case when l.md_variant = 'new' then 'new' end, 'unknown') as grp
    from leads l
    cross join split s
    where l.created_at >= s.started_at
),
report as (
    select 1 as ord, 'visitors' as metric, grp from visitors
    union all
    select 2, 'leads: ' || tbl, grp from grouped
    union all
    select 3, 'leads: TOTAL submissions', grp from grouped
    union all
    -- one person counted once, by the last 10 digits of the phone; the number itself is never shown
    select 4, 'leads: TOTAL unique people',
           case when bool_or(grp = 'new') then 'new' when bool_or(grp = 'old') then 'old' else 'unknown' end
    from grouped
    group by right(regexp_replace(phone, '\D', '', 'g'), 10)
)
select
    metric,
    count(*) filter (where grp = 'new')     as new_group,
    count(*) filter (where grp = 'old')     as old_group,
    count(*) filter (where grp = 'unknown') as unknown,
    count(*)                                as total
from report
group by ord, metric
order by ord, metric;


-- =====================================================================
-- DIAGNOSTIC: where do "unknown" visitors come from? (select this block and Run)
-- =====================================================================
with split as (
    select min(occurred_at) as started_at from public.tracking_events where metadata ? 'md_group'
),
unknown_visitors as (
    select e.visitor_id
    from public.tracking_events e
    cross join split s
    where e.occurred_at >= s.started_at
      and e.host in ('www.microdegree.work', 'microdegree.work')
    group by e.visitor_id
    having not bool_or(e.metadata ? 'md_group')
),
first_event as (
    select distinct on (e.visitor_id) e.visitor_id, e.path, e.occurred_at
    from public.tracking_events e
    join unknown_visitors u using (visitor_id)
    cross join split s
    where e.occurred_at >= s.started_at
    order by e.visitor_id, e.occurred_at
)
select
    '/' || split_part(path, '/', 2)          as first_section,
    (occurred_at at time zone 'Asia/Kolkata')::date as day,
    count(*)                                 as visitors
from first_event
group by 1, 2
having count(*) >= 5
order by visitors desc
limit 40;
