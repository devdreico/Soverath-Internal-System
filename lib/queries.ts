"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/provider";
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
      let request = client!.from(table).select(select).order(order.column, { ascending: order.ascending ?? true });
      if (limit) request = request.limit(limit);
      const { data, error } = await request;
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

export function useEntities() {
  return useTable<Entity>(qk.entities, "entities", "*", { column: "name" });
}

export function useEntity(idOrSlug?: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.entity(idOrSlug ?? "none"),
    enabled: ready && Boolean(idOrSlug),
    queryFn: async () => {
      const column = idOrSlug && /^[0-9a-f-]{36}$/i.test(idOrSlug) ? "id" : "slug";
      const { data, error } = await client!.from("entities").select("*").eq(column, idOrSlug!).maybeSingle();
      if (error) throw error;
      return (data ?? null) as Entity | null;
    },
  });
}

export function useRelationships() {
  return useTable<EntityRelationship>(qk.relationships, "entity_relationships", "*", { column: "created_at", ascending: false });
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
      const { data, error } = await client!.from("entity_documents").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return (data ?? null) as EntityDocument | null;
    },
  });
}

export function useMissions() {
  return useTable<Mission>(qk.missions, "missions", "*", { column: "created_at", ascending: false });
}

export function useProjects() {
  return useTable<Project>(qk.projects, "projects", "*", { column: "created_at", ascending: false });
}

export function useTasks() {
  return useTable<Task>(qk.tasks, "tasks", "*", { column: "created_at", ascending: false });
}

export function useMetrics() {
  return useTable<Metric>(qk.metrics, "metrics", "*", { column: "name" });
}

export function useMetricValues() {
  return useTable<MetricValue>(qk.metricValues, "metric_values", "*", { column: "recorded_on", ascending: false }, 1000);
}

export function useAccounts() {
  return useTable<InternalAccount>(qk.accounts, "internal_accounts", "*", { column: "name" });
}

export function useAccountBalances() {
  return useTable<{ id: string; balance_cop: number }>(qk.accountBalances, "account_balances", "id,balance_cop", { column: "id" });
}

export function useOperations() {
  return useTable<OperationEvent>(qk.operations, "operation_events", "*", { column: "occurred_on", ascending: false }, 1000);
}

export function useAuditEvents() {
  return useTable<AuditEvent>(qk.audit, "audit_events", "*", { column: "created_at", ascending: false }, 30);
}

export function useRoadmapNodes() {
  return useTable<RoadmapNode>(qk.roadmap, "roadmap_nodes", "*", { column: "occurred_on", ascending: false });
}

export function usePeople() {
  return useTable<Person>(qk.people, "people", "*", { column: "display_name" });
}

export function useRoadmapProjects() {
  return useTable<RoadmapProject>(qk.roadmapProjects, "roadmap_projects", "*", { column: "target_date", ascending: true });
}

export function useRoadmapProjectSteps() {
  return useTable<RoadmapProjectStep>(qk.roadmapProjectSteps, "roadmap_project_steps", "*", { column: "position", ascending: true });
}

export function useResourceCounts(area: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.resourceCounts(area),
    enabled: ready,
    queryFn: async () => {
      const { data, error } = await client!.from("resource_library_counts").select("entity_id,folder_id,asset_count").eq("area", area);
      if (error) throw error;
      return (data ?? []) as ResourceCount[];
    },
  });
}

export function useFolders(entityId?: string | null, area?: string) {
  const { client, ready } = useSupabaseReady();
  return useQuery({
    queryKey: qk.folders(entityId ?? "none", area ?? "none"),
    enabled: ready && Boolean(entityId && area),
    queryFn: async () => {
      const { data, error } = await client!.from("resource_folders").select("*").eq("entity_id", entityId!).eq("area", area!).order("sort_order").order("name");
      if (error) throw error;
      return (data ?? []) as ResourceFolder[];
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
      let request = client!
        .from("resources")
        .select("*")
        .eq("area", filters.area)
        .eq("entity_id", filters.entityId!)
        .order("created_at", { ascending: false })
        .limit(pageSize);
      request = filters.folderId ? request.eq("folder_id", filters.folderId) : request.is("folder_id", null);
      const term = (filters.search ?? "").trim().replace(/[,()%_"'\\]/g, "");
      if (term) request = request.or(`name.ilike.%${term}%,caption.ilike.%${term}%`);
      const { data, error } = await request;
      if (error) throw error;
      return (data ?? []) as Resource[];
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
      const { data, error } = await client!.from("ai_concepts").select("*").eq("entity_id", entityId!).order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AiConcept[];
    },
  });
}

export function useAllConcepts() {
  return useTable<AiConcept>(["concepts-all"], "ai_concepts", "*", { column: "updated_at", ascending: false });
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
