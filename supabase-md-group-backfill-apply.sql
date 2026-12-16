-- CHANGES DATA. Backfills md_group on lead rows that have none, since the split started.
-- Run the whole file once in the Supabase SQL editor. It runs as one transaction and is safe to re-run.
-- A row is filled if EITHER
--   a) its thank-you page view matches exactly one session with one group (preview Query 2), or
--   b) no new-group visitor was active on the old site around the time of the lead (preview Query 3) -> 'old'.
-- Every changed row (table + id only) is saved in md_group_backfill. UNDO is at the bottom.

begin;

create table if not exists public.md_group_backfill (
    tbl       text not null,
    lead_id   uuid not null,
    grp       text not null check (grp in ('new', 'old')),
    method    text not null,          -- 'thank_you_match' | 'elimination'
    filled_at timestamptz not null default now(),
    primary key (tbl, lead_id)
);
-- No policies: the public (anon) key cannot read or write it.
alter table public.md_group_backfill enable row level security;
revoke all on public.md_group_backfill from anon, authenticated;

with split as (
    select min(occurred_at) as started_at from public.tracking_events where metadata ? 'md_group'
),
leads as (
              select 'google_adpage' as tbl, '/thankyou5'  as path, id, created_at, md_group, md_variant from public.google_adpage
    union all select 'demo_cloud',           '/demovideo1',         id, created_at, md_group, md_variant from public.demo_cloud
    union all select 'demo_devops',          '/demovideo2',         id, created_at, md_group, md_variant from public.demo_devops
    union all select 'demo_genai',           '/demovideo3',         id, created_at, md_group, md_variant from public.demo_genai
    union all select 'career_mentor',        null,                  id, created_at, md_group, md_variant from public.career_mentor
    union all select 'free_consultation',    null,                  id, created_at, md_group, md_variant from public.free_consultation
    union all select 'download_curriculum',  null,                  id, created_at, md_group, md_variant from public.download_curriculum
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
matched as (
    select p.tbl, p.id, min(p.grp) as grp
    from pairs p
    join claims c using (session_id)
    group by p.tbl, p.id
    having count(distinct p.session_id) = 1
       and max(c.lead_count) = 1
       and count(distinct p.grp) = 1
       and min(p.grp) in ('new', 'old')
),
decided as (
    select
        t.tbl, t.id,
        coalesce(m.grp, 'old') as grp,
        case when m.grp is null then 'elimination' else 'thank_you_match' end as method
    from todo t
    left join matched m on m.tbl = t.tbl and m.id = t.id
    where m.grp is not null
       or not exists (
            select 1 from public.tracking_events e
            where e.occurred_at between t.created_at - interval '30 minutes'
                                    and t.created_at + interval '1 minute'
              and e.metadata->>'md_group' = 'new'
              and not (e.metadata ? 'md_variant')
          )
)
insert into public.md_group_backfill (tbl, lead_id, grp, method)
select tbl, id, grp, method from decided
on conflict (tbl, lead_id) do nothing;

update public.google_adpage t       set md_group = b.grp from public.md_group_backfill b where b.tbl = 'google_adpage'       and b.lead_id = t.id and t.md_group is null;
update public.demo_cloud t          set md_group = b.grp from public.md_group_backfill b where b.tbl = 'demo_cloud'          and b.lead_id = t.id and t.md_group is null;
update public.demo_devops t         set md_group = b.grp from public.md_group_backfill b where b.tbl = 'demo_devops'         and b.lead_id = t.id and t.md_group is null;
update public.demo_genai t          set md_group = b.grp from public.md_group_backfill b where b.tbl = 'demo_genai'          and b.lead_id = t.id and t.md_group is null;
update public.career_mentor t       set md_group = b.grp from public.md_group_backfill b where b.tbl = 'career_mentor'       and b.lead_id = t.id and t.md_group is null;
update public.free_consultation t   set md_group = b.grp from public.md_group_backfill b where b.tbl = 'free_consultation'   and b.lead_id = t.id and t.md_group is null;
update public.download_curriculum t set md_group = b.grp from public.md_group_backfill b where b.tbl = 'download_curriculum' and b.lead_id = t.id and t.md_group is null;

commit;

-- What was filled.
select tbl, grp, method, count(*) as rows from public.md_group_backfill group by tbl, grp, method order by tbl, grp, method;


-- =====================================================================
-- UNDO (run only if needed; select these lines and Run)
-- =====================================================================
-- update public.google_adpage t       set md_group = null from public.md_group_backfill b where b.tbl = 'google_adpage'       and b.lead_id = t.id;
-- update public.demo_cloud t          set md_group = null from public.md_group_backfill b where b.tbl = 'demo_cloud'          and b.lead_id = t.id;
-- update public.demo_devops t         set md_group = null from public.md_group_backfill b where b.tbl = 'demo_devops'         and b.lead_id = t.id;
-- update public.demo_genai t          set md_group = null from public.md_group_backfill b where b.tbl = 'demo_genai'          and b.lead_id = t.id;
-- update public.career_mentor t       set md_group = null from public.md_group_backfill b where b.tbl = 'career_mentor'       and b.lead_id = t.id;
-- update public.free_consultation t   set md_group = null from public.md_group_backfill b where b.tbl = 'free_consultation'   and b.lead_id = t.id;
-- update public.download_curriculum t set md_group = null from public.md_group_backfill b where b.tbl = 'download_curriculum' and b.lead_id = t.id;
-- delete from public.md_group_backfill;
