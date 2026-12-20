-- SIS · Personas y pipeline lineal de proyectos.
-- Aplicar después de 0006.

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  legal_name text,
  email text,
  phone text,
  relationship_type text not null default 'collaborator'
    check (relationship_type in ('founder','partner','employee','contractor','advisor','operator','supplier','ally','collaborator','other')),
  status text not null default 'pending'
    check (status in ('active','inactive','pending','historical')),
  role text not null default '',
  responsibilities text not null default '',
  notes text not null default '',
  start_date date,
  end_date date,
  provenance text not null default 'needs_confirmation'
    check (provenance in ('founder_confirmed','public_observation','inferred','demo_placeholder','needs_confirmation')),
  source_url text,
  source_observed_at date,
  confidential boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.person_entity_assignments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  entity_id uuid not null references public.entities(id) on delete cascade,
  role text not null default '',
  is_primary boolean not null default false,
  status text not null default 'active' check (status in ('active','inactive','pending')),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  unique (person_id, entity_id)
);

create table if not exists public.person_project_assignments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  role text not null default '',
  is_responsible boolean not null default false,
  status text not null default 'active' check (status in ('active','inactive','pending')),
  created_at timestamptz not null default now(),
  unique (person_id, project_id)
);

create table if not exists public.roadmap_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  entity_id uuid references public.entities(id) on delete set null,
  owner_person_id uuid references public.people(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft','planned','in_progress','blocked','at_risk','completed','paused','cancelled')),
  start_date date,
  target_date date,
  completed_at timestamptz,
  provenance text not null default 'founder_confirmed'
    check (provenance in ('founder_confirmed','public_observation','inferred','demo_placeholder','needs_confirmation')),
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.roadmap_project_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.roadmap_projects(id) on delete cascade,
  mission_id uuid not null references public.missions(id) on delete cascade,
  position integer not null default 0,
  status text not null default 'todo'
    check (status in ('todo','in_progress','blocked','completed','skipped')),
  responsible_person_id uuid references public.people(id) on delete set null,
  due_date date,
  blocked_reason text not null default '',
  depends_on_step_ids uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, mission_id),
  unique (project_id, position)
);

alter table public.people enable row level security;
alter table public.person_entity_assignments enable row level security;
alter table public.person_project_assignments enable row level security;
alter table public.roadmap_projects enable row level security;
alter table public.roadmap_project_steps enable row level security;

create policy people_founder_all on public.people
for all to authenticated
using ((select private.is_founder()))
with check ((select private.is_founder()));

create policy person_entity_assignments_founder_all on public.person_entity_assignments
for all to authenticated
using ((select private.is_founder()))
with check ((select private.is_founder()));

create policy person_project_assignments_founder_all on public.person_project_assignments
for all to authenticated
using ((select private.is_founder()))
with check ((select private.is_founder()));

create policy roadmap_projects_founder_all on public.roadmap_projects
for all to authenticated
using ((select private.is_founder()))
with check ((select private.is_founder()));

create policy roadmap_project_steps_founder_all on public.roadmap_project_steps
for all to authenticated
using ((select private.is_founder()))
with check ((select private.is_founder()));

create policy people_require_aal2 on public.people
as restrictive for all to authenticated
using ((select auth.jwt() ->> 'aal') = 'aal2')
with check ((select auth.jwt() ->> 'aal') = 'aal2');

create policy person_entity_assignments_require_aal2 on public.person_entity_assignments
as restrictive for all to authenticated
using ((select auth.jwt() ->> 'aal') = 'aal2')
with check ((select auth.jwt() ->> 'aal') = 'aal2');

create policy person_project_assignments_require_aal2 on public.person_project_assignments
as restrictive for all to authenticated
using ((select auth.jwt() ->> 'aal') = 'aal2')
with check ((select auth.jwt() ->> 'aal') = 'aal2');

create policy roadmap_projects_require_aal2 on public.roadmap_projects
as restrictive for all to authenticated
using ((select auth.jwt() ->> 'aal') = 'aal2')
with check ((select auth.jwt() ->> 'aal') = 'aal2');

create policy roadmap_project_steps_require_aal2 on public.roadmap_project_steps
as restrictive for all to authenticated
using ((select auth.jwt() ->> 'aal') = 'aal2')
with check ((select auth.jwt() ->> 'aal') = 'aal2');

create trigger people_touch_updated_at
before update on public.people
for each row execute function private.touch_updated_at();

create trigger roadmap_projects_touch_updated_at
before update on public.roadmap_projects
for each row execute function private.touch_updated_at();

create trigger roadmap_project_steps_touch_updated_at
before update on public.roadmap_project_steps
for each row execute function private.touch_updated_at();

drop table if exists public.system_ideas cascade;
