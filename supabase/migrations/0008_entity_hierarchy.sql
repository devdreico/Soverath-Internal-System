-- SIS · Clasificación y jerarquía visual de entidades.
-- Aplicar después de 0007.

alter table public.entities
  add column if not exists scope text not null default 'unknown'
    check (scope in ('internal','external','client','partner','concept','unknown')),
  add column if not exists ownership_status text not null default 'needs_confirmation'
    check (ownership_status in ('founder_confirmed','partially_confirmed','needs_confirmation','external')),
  add column if not exists profile_image_path text,
  add column if not exists profile_image_alt text not null default '',
  add column if not exists short_name text not null default '',
  add column if not exists color_token text not null default 'neutral',
  add column if not exists hierarchy_order integer not null default 100,
  add column if not exists hierarchy_visible boolean not null default true,
  add column if not exists is_archived boolean not null default false;

alter table public.entity_relationships
  add column if not exists relationship_direction text not null default 'directed'
    check (relationship_direction in ('directed','bidirectional')),
  add column if not exists confirmed_at timestamptz,
  add column if not exists evidence_status text not null default 'needs_confirmation'
    check (evidence_status in ('founder_confirmed','public_observation','inferred','demo_placeholder','needs_confirmation'));

create index if not exists entities_scope_idx on public.entities(scope);
create index if not exists entities_hierarchy_visible_idx on public.entities(hierarchy_visible, hierarchy_order);
create index if not exists entity_relationships_evidence_idx on public.entity_relationships(evidence_status);

-- Backfill conservador: solo clasifica coordenadoras confirmadas por Founder.
update public.entities
set scope = 'internal',
    ownership_status = 'founder_confirmed',
    short_name = coalesce(nullif(short_name, ''), name),
    hierarchy_visible = true
where lower(regexp_replace(name, '[[:space:]_]+', ' ', 'g')) in (
  'soverath holding',
  'soverath capital',
  'soverath society',
  'soverath wholesales',
  'soverath loom',
  'soverath logistic',
  'soverath logistics'
);

update public.entities
set scope = 'external',
    ownership_status = 'external'
where scope = 'unknown'
  and lower(regexp_replace(name, '[[:space:]_]+', ' ', 'g')) not in (
    'soverath holding',
    'soverath capital',
    'soverath society',
    'soverath wholesales',
    'soverath loom',
    'soverath logistic',
    'soverath logistics'
  );

-- Crear las coordenadoras confirmadas si aún no existen.
insert into public.entities (slug, name, short_name, entity_type, status, summary, description, scope, ownership_status, hierarchy_order, provenance)
values
  ('soverath-holding', 'Soverath Holding', 'Holding', 'coordinator', 'active', 'Coordinación matriz de la estructura operativa.', 'Nodo raíz de las coordenadoras y proyectos de la red Soverath.', 'internal', 'founder_confirmed', 10, 'founder_confirmed'),
  ('soverath-capital', 'Soverath Capital', 'Capital', 'coordinator', 'needs_review', 'Coordinadora de administración y analítica de capital.', '', 'internal', 'founder_confirmed', 20, 'founder_confirmed'),
  ('soverath-society', 'Soverath Society', 'Society', 'coordinator', 'needs_review', 'Coordinadora interna de comunidad y proyectos sociales.', '', 'internal', 'founder_confirmed', 30, 'founder_confirmed'),
  ('soverath-wholesales', 'Soverath Wholesales', 'Wholesales', 'coordinator', 'active', 'Coordinadora comercial mayorista y de canales.', '', 'internal', 'founder_confirmed', 40, 'founder_confirmed'),
  ('soverath-loom', 'Soverath Loom', 'Loom', 'coordinator', 'needs_review', 'Coordinadora interna de tejido operacional y conexiones.', '', 'internal', 'founder_confirmed', 50, 'founder_confirmed'),
  ('soverath-logistic', 'Soverath Logistic', 'Logistic', 'coordinator', 'active', 'Coordinadora logística y operativa de distribución.', '', 'internal', 'founder_confirmed', 60, 'founder_confirmed')
on conflict (slug) do update set
  scope = 'internal',
  ownership_status = 'founder_confirmed',
  short_name = coalesce(nullif(public.entities.short_name, ''), excluded.short_name),
  hierarchy_visible = true;

-- Asignar Holding como raíz principal.
update public.entities holding
set parent_id = null
where holding.slug = 'soverath-holding';

update public.entities child
set parent_id = (select id from public.entities where slug = 'soverath-holding')
where child.slug in (
  'soverath-capital',
  'soverath-society',
  'soverath-wholesales',
  'soverath-loom',
  'soverath-logistic'
);

-- Crear relaciones internas principales solo si ambas entidades existen.
insert into public.entity_relationships (
  source_entity_id, target_entity_id, relationship_type, evidence,
  source_url, provenance, evidence_status, relationship_direction, confirmed_at
)
select
  parent.id,
  child.id,
  'coordinates',
  'Coordinadora confirmada por Founder.',
  null,
  'founder_confirmed',
  'founder_confirmed',
  'directed',
  now()
from public.entities parent
cross join public.entities child
where parent.slug = 'soverath-holding'
  and child.slug in (
    'soverath-capital',
    'soverath-society',
    'soverath-wholesales',
    'soverath-loom',
    'soverath-logistic'
  )
on conflict (source_entity_id, target_entity_id, relationship_type) do update set
  evidence_status = 'founder_confirmed',
  provenance = 'founder_confirmed',
  confirmed_at = coalesce(public.entity_relationships.confirmed_at, now());
