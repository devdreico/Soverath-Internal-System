-- SIS · Verificación de esquema en producción (solo lectura)
-- Ejecutar en Supabase → SQL Editor. No modifica datos.

-- 1. Tablas esperadas por migración.
with expected(table_name, migration) as (
  values
    ('entities', '0001'), ('entity_relationships', '0001'), ('entity_documents', '0001'),
    ('missions', '0001'), ('projects', '0001'), ('tasks', '0001'),
    ('metrics', '0001'), ('metric_values', '0001'), ('internal_accounts', '0001'),
    ('operation_events', '0001'), ('resources', '0001'), ('record_revisions', '0001'),
    ('audit_events', '0001'),
    ('resource_folders', '0002'), ('ai_concepts', '0002'), ('ai_concept_revisions', '0002'),
    ('ai_action_proposals', '0003'),
    ('mfa_recovery_codes', '0004'),
    ('roadmap_nodes', '0005'),
    ('people', '0007'), ('person_entity_assignments', '0007'),
    ('person_project_assignments', '0007'), ('roadmap_projects', '0007'),
    ('roadmap_project_steps', '0007')
)
select e.migration, e.table_name, (t.table_name is not null) as present
from expected e
left join information_schema.tables t
  on t.table_schema = 'public' and t.table_name = e.table_name
order by e.migration, e.table_name;

-- 2. Vistas requeridas por la interfaz.
select table_name as view_name, 'present' as status
from information_schema.views
where table_schema = 'public' and table_name in ('account_balances', 'resource_library_counts')
order by table_name;

-- 3. RLS activo en tablas públicas (debe ser true en todas las de datos).
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

-- 4. Bucket privado de archivos.
select id, public, file_size_limit
from storage.buckets
where id = 'sis-private';

-- 5. Conteo rápido por tabla principal (verifica acceso con la sesión actual).
select
  (select count(*) from public.entities) as entities,
  (select count(*) from public.entity_documents) as documents,
  (select count(*) from public.resources) as resources,
  (select count(*) from public.resource_folders) as folders,
  (select count(*) from public.tasks) as tasks,
  (select count(*) from public.operation_events) as operations;

-- 6. Jerarquía y clasificación 0008.
select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'entities' and column_name in (
      'scope','ownership_status','profile_image_path','profile_image_alt',
      'short_name','hierarchy_order','hierarchy_visible','is_archived'
    ))
    or (table_name = 'entity_relationships' and column_name in (
      'relationship_direction','confirmed_at','evidence_status'
    ))
  )
order by table_name, column_name;
