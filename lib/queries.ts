"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/provider";
import { collectPages } from "@/lib/pagination";
import type {
  AiConcept,
  AuditEvent,
  Entity,
  EntityDocument,
  EntityRelationship,
  InternalAccount,
  Metric,
  MetricValue,
  Mission,
  OperationEvent,
  Person,
  Project,
  Resource,
  ResourceFolder,
  RoadmapProject,
  RoadmapProjectStep,
  Task,
} from "@/lib/types";

export type RoadmapNode = {
  id: string;
  node_type: string;
  title: string;
  description?: string | null;
  status: string;
  occurred_on?: string | null;
  entity_id?: string | null;
};

export type ResourceCount = { entity_id: string | null; folder_id: string | null; asset_count: number };

export const qk = {
  entities: ["entities"] as const,
  entity: (idOrSlug: string) => ["entities", idOrSlug] as const,
  relationships: ["relationships"] as const,
  documents: ["documents"] as const,
  document: (id: string) => ["documents", id] as const,
  missions: ["missions"] as const,
  projects: ["projects"] as const,
  tasks: ["tasks"] as const,
  metrics: ["metrics"] as const,
  metricValues: ["metric-values"] as const,
  accounts: ["accounts"] as const,
  accountBalances: ["account-balances"] as const,
  operations: ["operations"] as const,
  audit: ["audit"] as const,
  roadmap: ["roadmap"] as const,
  roadmapProjects: ["roadmap-projects"] as const,
  roadmapProjectSteps: ["roadmap-project-steps"] as const,
  people: ["people"] as const,
  resources: (params: Record<string, string | number | null | undefined>) => ["resources", params] as const,
  resourceCounts: (area: string) => ["resource-counts", area] as const,
  folders: (entityId: string, area: string) => ["folders", entityId, area] as const,
  concepts: (entityId: string) => ["concepts", entityId] as const,
};

const QUERY_PAGE_SIZE = 500;
const QUERY_MAX_ROWS = 10_000;

export function useSupabaseReady() {
  const { client, status } = useAuth();
  return { client, ready: Boolean(client) && status === "ready" };
}

function useTable<T>(key: readonly unknown[], table: string, select: string, order: { column: string; ascending?: boolean }, limit?: number) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: key,
    enabled: ready,
    queryFn: async () => {
      const readPage = async (offset: number, pageSize: number) => {
        let request = client!.from(table).select(select).order(order.column, { ascending: order.ascending ?? true });
        if (order.column !== "id") request = request.order("id", { ascending: true });
        const { data, error } = await request.range(offset, offset + pageSize - 1);
        if (error) throw error;
        return (data ?? []) as T[];
      };

      if (limit !== undefined) return readPage(0, limit);
      return collectPages(readPage, QUERY_PAGE_SIZE, QUERY_MAX_ROWS);
    },
  });
}

export function useEntities() {
  return useTable<Entity>(
    qk.entities,
    "entities",
    "id,slug,name,entity_type,status,summary,description,parent_id,source_url,catalog_source_url,provenance,source_observed_at,scope,ownership_status,profile_image_path,profile_image_alt,short_name,color_token,hierarchy_order,hierarchy_visible,is_archived,updated_at",
    { column: "name" },
  );
}

export function useEntity(idOrSlug?: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.entity(idOrSlug ?? "none"),
    enabled: ready && Boolean(idOrSlug),
    queryFn: async () => {
      const column = idOrSlug && /^[0-9a-f-]{36}$/i.test(idOrSlug) ? "id" : "slug";
      const { data, error } = await client!
        .from("entities")
        .select("id,slug,name,entity_type,status,summary,description,parent_id,source_url,catalog_source_url,provenance,source_observed_at,scope,ownership_status,profile_image_path,profile_image_alt,short_name,color_token,hierarchy_order,hierarchy_visible,is_archived,updated_at")
        .eq(column, idOrSlug!)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as Entity | null;
    },
  });
}

export function useRelationships() {
  return useTable<EntityRelationship>(
    qk.relationships,
    "entity_relationships",
    "id,source_entity_id,target_entity_id,relationship_type,evidence,source_url,provenance,relationship_direction,confirmed_at,evidence_status,created_at",
    { column: "created_at", ascending: false },
  );
}

export function useDocuments() {
  return useTable<EntityDocument>(
    qk.documents,
    "entity_documents",
    "id,seed_key,entity_id,title,document_type,source_url,source_observed_at,provenance,updated_at",
    { column: "updated_at", ascending: false },
  );
}

export function useDocument(id?: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.document(id ?? "none"),
    enabled: ready && Boolean(id),
    queryFn: async () => {
      const { data, error } = await client!
        .from("entity_documents")
        .select("id,seed_key,entity_id,title,document_type,content,source_url,source_observed_at,provenance,created_at,updated_at")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as EntityDocument | null;
    },
  });
}

export function useMissions() {
  return useTable<Mission>(qk.missions, "missions", "id,entity_id,title,goal,success_metric,status,target_date,updated_at,created_at", { column: "created_at", ascending: false });
}

export function useProjects() {
  return useTable<Project>(qk.projects, "projects", "id,mission_id,entity_id,title,summary,status,target_date,created_at,updated_at", { column: "created_at", ascending: false });
}

export function useTasks() {
  return useTable<Task>(qk.tasks, "tasks", "id,mission_id,project_id,entity_id,title,notes,status,priority,due_date,created_at,updated_at", { column: "created_at", ascending: false });
}

export function useMetrics() {
  return useTable<Metric>(qk.metrics, "metrics", "id,entity_id,name,description,unit,frequency,target_value", { column: "name" });
}

export function useMetricValues() {
  return useTable<MetricValue>(qk.metricValues, "metric_values", "id,metric_id,value,recorded_on,note,provenance", { column: "recorded_on", ascending: false });
}

export function useAccounts() {
  return useTable<InternalAccount>(qk.accounts, "internal_accounts", "id,entity_id,name,account_type,currency,opening_balance_cop,purpose,is_active,created_at", { column: "name" });
}

export function useAccountBalances() {
  return useTable<{ id: string; balance_cop: number }>(qk.accountBalances, "account_balances", "id,balance_cop", { column: "id" });
}

export function useOperations() {
  return useTable<OperationEvent>(qk.operations, "operation_events", "id,entity_id,account_id,counter_account_id,event_type,account_effect,title,occurred_on,amount_cop,details,notes", { column: "occurred_on", ascending: false });
}

export function useAuditEvents() {
  return useTable<AuditEvent>(qk.audit, "audit_events", "id,record_table,record_id,action,label,actor_id,created_at", { column: "created_at", ascending: false }, 30);
}

export function useRoadmapNodes() {
  return useTable<RoadmapNode>(qk.roadmap, "roadmap_nodes", "id,node_type,title,description,status,occurred_on,entity_id,mission_id,project_id,provenance,source_url,created_at,updated_at", { column: "occurred_on", ascending: false });
}

export function usePeople() {
  return useTable<Person>(qk.people, "people", "id,display_name,legal_name,email,phone,relationship_type,status,role,responsibilities,notes,start_date,end_date,provenance,source_url,source_observed_at,confidential,created_at,updated_at", { column: "display_name" });
}

export function useRoadmapProjects() {
  return useTable<RoadmapProject>(qk.roadmapProjects, "roadmap_projects", "id,title,summary,entity_id,owner_person_id,status,start_date,target_date,completed_at,provenance,source_url,created_at,updated_at", { column: "target_date", ascending: true });
}

export function useRoadmapProjectSteps() {
  return useTable<RoadmapProjectStep>(qk.roadmapProjectSteps, "roadmap_project_steps", "id,project_id,mission_id,position,status,responsible_person_id,due_date,blocked_reason,depends_on_step_ids,created_at,updated_at", { column: "position", ascending: true });
}

export function useResourceCounts(area: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.resourceCounts(area),
    enabled: ready,
    queryFn: async () => {
      return collectPages(async (offset, pageSize) => {
        const { data, error } = await client!
          .from("resource_library_counts")
          .select("entity_id,folder_id,asset_count")
          .eq("area", area)
          .order("entity_id", { ascending: true })
          .order("folder_id", { ascending: true })
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        return (data ?? []) as ResourceCount[];
      }, QUERY_PAGE_SIZE, QUERY_MAX_ROWS);
    },
  });
}

export function useFolders(entityId?: string | null, area?: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.folders(entityId ?? "none", area ?? "none"),
    enabled: ready && Boolean(entityId && area),
    queryFn: async () => {
      return collectPages(async (offset, pageSize) => {
        const { data, error } = await client!
          .from("resource_folders")
          .select("id,entity_id,project_id,area,parent_folder_id,name,category,sort_order,created_at,updated_at")
          .eq("entity_id", entityId!)
          .eq("area", area!)
          .order("sort_order")
          .order("name")
          .order("id")
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        return (data ?? []) as ResourceFolder[];
      }, QUERY_PAGE_SIZE, QUERY_MAX_ROWS);
    },
  });
}

export type ResourceFilters = {
  entityId?: string | null;
  area: string;
  folderId?: string | null;
  search?: string;
  pageSize?: number;
};

export function useResources(filters: ResourceFilters) {
  const { client, ready } = useSupabaseReady();
  const pageSize = filters.pageSize ?? 48;
  return useQuery({
    queryKey: qk.resources({ ...filters, pageSize }),
    enabled: ready && Boolean(filters.entityId),
    queryFn: async () => {
      const term = (filters.search ?? "").trim().replace(/[,()%_"'\\]/g, "");
      return collectPages(async (offset, chunkSize) => {
        if (offset >= pageSize) return [];
        const currentSize = Math.min(chunkSize, pageSize - offset);
        let request = client!
          .from("resources")
          .select("id,entity_id,document_id,project_id,folder_id,ai_concept_id,area,category,name,mime_type,byte_size,storage_path,caption,alt_text,processing_status,width_px,height_px,duration_ms,checksum_sha256,created_at,updated_at")
          .eq("area", filters.area)
          .eq("entity_id", filters.entityId!)
          .order("created_at", { ascending: false })
          .order("id")
          .limit(pageSize);
        request = filters.folderId ? request.eq("folder_id", filters.folderId) : request.is("folder_id", null);
        if (term) request = request.or(`name.ilike.%${term}%,caption.ilike.%${term}%`);
        const { data, error } = await request.range(offset, offset + currentSize - 1);
        if (error) throw error;
        return (data ?? []) as Resource[];
      }, Math.min(QUERY_PAGE_SIZE, pageSize), Math.min(pageSize, QUERY_MAX_ROWS));
    },
  });
}

export function useRecentGallery(limit = 8) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: ["recent-gallery", limit],
    enabled: ready,
    queryFn: async () => {
      const { data, error } = await client!
        .from("resources")
        .select("id,entity_id,name,mime_type,storage_path,width_px,height_px,byte_size,created_at")
        .eq("area", "gallery")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as Pick<Resource, "id" | "entity_id" | "name" | "mime_type" | "storage_path" | "width_px" | "height_px" | "byte_size" | "created_at">[];
    },
  });
}

export function useConcepts(entityId?: string | null) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.concepts(entityId ?? "none"),
    enabled: ready && Boolean(entityId),
    queryFn: async () => {
      return collectPages(async (offset, pageSize) => {
        const { data, error } = await client!
          .from("ai_concepts")
          .select("id,entity_id,project_id,title,slug,content_md,tags,status,metadata,created_at,updated_at")
          .eq("entity_id", entityId!)
          .order("updated_at", { ascending: false })
          .order("id")
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        return (data ?? []) as AiConcept[];
      }, QUERY_PAGE_SIZE, QUERY_MAX_ROWS);
    },
  });
}

export function useAllConcepts() {
  return useTable<AiConcept>(["concepts-all"], "ai_concepts", "id,entity_id,project_id,title,slug,content_md,tags,status,metadata,created_at,updated_at", { column: "updated_at", ascending: false });
}

export function useInvalidate() {
  const queryClient = useQueryClient();
  return (keys: readonly (readonly unknown[])[]) => {
    for (const key of keys) void queryClient.invalidateQueries({ queryKey: key });
  };
}

export function errorMessage(error: unknown) {
  if (!error) return "";
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (["PGRST204", "PGRST205", "42P01", "42703"].includes(code)) {
    return "Falta una migración de Supabase. Revisa el estado con supabase/verify.sql y aplica las pendientes.";
  }
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) return String(error.message);
  return "Ocurrió un error inesperado.";
}
