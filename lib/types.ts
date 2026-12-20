export type EntityType = "coordinator" | "company" | "brand" | "service" | "concept" | "system" | "project" | "channel";
export type Provenance = "founder_confirmed" | "public_observation" | "inferred" | "demo_placeholder" | "needs_confirmation";

export interface Entity {
  id: string;
  slug: string;
  name: string;
  entity_type: EntityType;
  status: string;
  summary: string;
  description: string;
  parent_id: string | null;
  source_url: string | null;
  catalog_source_url: string | null;
  provenance: Provenance;
  source_observed_at: string | null;
  scope: "internal" | "external" | "client" | "partner" | "concept" | "unknown";
  ownership_status: "founder_confirmed" | "partially_confirmed" | "needs_confirmation" | "external";
  profile_image_path: string | null;
  profile_image_alt: string;
  short_name: string;
  color_token: string;
  hierarchy_order: number;
  hierarchy_visible: boolean;
  is_archived: boolean;
  updated_at: string;
}

export interface EntityDocument {
  id: string;
  seed_key: string | null;
  entity_id: string | null;
  title: string;
  document_type: string;
  content: string;
  source_url: string | null;
  source_observed_at: string | null;
  provenance: Provenance;
  updated_at: string;
}

export interface Mission {
  id: string;
  entity_id: string | null;
  title: string;
  goal: string;
  success_metric: string;
  status: "planned" | "active" | "blocked" | "completed" | "cancelled";
  target_date: string | null;
  updated_at: string;
}

export interface Project {
  id: string;
  mission_id: string | null;
  entity_id: string | null;
  title: string;
  summary: string;
  status: string;
  target_date: string | null;
}

export interface Task {
  id: string;
  mission_id: string | null;
  project_id: string | null;
  entity_id: string | null;
  title: string;
  notes: string;
  status: "todo" | "doing" | "blocked" | "done";
  priority: "low" | "normal" | "high" | "urgent";
  due_date: string | null;
}

export interface Person {
  id: string;
  display_name: string;
  legal_name: string;
  email: string;
  phone: string;
  relationship_type: "founder" | "partner" | "employee" | "contractor" | "advisor" | "operator" | "supplier" | "ally" | "collaborator" | "other";
  status: "active" | "inactive" | "pending" | "historical";
  role: string;
  responsibilities: string;
  notes: string;
  start_date: string | null;
  end_date: string | null;
  provenance: Provenance;
  source_url: string | null;
  source_observed_at: string | null;
  confidential: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoadmapProject {
  id: string;
  title: string;
  summary: string;
  entity_id: string | null;
  owner_person_id: string | null;
  status: "draft" | "planned" | "in_progress" | "blocked" | "at_risk" | "completed" | "paused" | "cancelled";
  start_date: string | null;
  target_date: string | null;
  completed_at: string | null;
  provenance: Provenance;
  source_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoadmapProjectStep {
  id: string;
  project_id: string;
  mission_id: string;
  position: number;
  status: "todo" | "in_progress" | "blocked" | "completed" | "skipped";
  responsible_person_id: string | null;
  due_date: string | null;
  blocked_reason: string;
  depends_on_step_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface Metric {
  id: string;
  entity_id: string | null;
  name: string;
  description: string;
  unit: string;
  frequency: string;
  target_value: number | null;
}

export interface MetricValue {
  id: string;
  metric_id: string;
  value: number;
  recorded_on: string;
  note: string;
  provenance: Provenance;
}

export interface InternalAccount {
  id: string;
  entity_id: string | null;
  name: string;
  account_type: string;
  currency: "COP";
  opening_balance_cop: number;
  purpose: string;
  is_active: boolean;
  created_at: string;
}

export interface OperationEvent {
  id: string;
  entity_id: string | null;
  account_id: string | null;
  counter_account_id: string | null;
  event_type: string;
  account_effect: "increase" | "decrease" | "none";
  title: string;
  occurred_on: string;
  amount_cop: number | null;
  details: Record<string, unknown>;
  notes: string;
}

export interface Resource {
  id: string;
  entity_id: string | null;
  document_id: string | null;
  project_id: string | null;
  folder_id: string | null;
  ai_concept_id: string | null;
  area: "gallery" | "documents" | "ai_concepts";
  category: string;
  name: string;
  mime_type: string;
  byte_size: number;
  storage_path: string;
  caption: string;
  alt_text: string;
  processing_status: "ready" | "pending" | "failed";
  width_px: number | null;
  height_px: number | null;
  duration_ms: number | null;
  checksum_sha256: string | null;
  created_at: string;
  updated_at: string;
}

export type LibraryArea = "gallery" | "documents" | "ai_concepts";

export interface ResourceFolder {
  id: string;
  entity_id: string;
  project_id: string | null;
  area: LibraryArea;
  parent_folder_id: string | null;
  name: string;
  category: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AiConcept {
  id: string;
  entity_id: string;
  project_id: string | null;
  title: string;
  slug: string;
  content_md: string;
  tags: string[];
  status: "draft" | "approved" | "archived";
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface EntityRelationship {
  id: string;
  source_entity_id: string;
  target_entity_id: string;
  relationship_type: string;
  evidence: string;
  source_url: string | null;
  provenance: Provenance;
  relationship_direction?: "directed" | "bidirectional";
  confirmed_at?: string | null;
  evidence_status?: "founder_confirmed" | "public_observation" | "inferred" | "demo_placeholder" | "needs_confirmation";
}

export interface AuditEvent {
  id: string;
  record_table: string;
  record_id: string | null;
  action: string;
  label: string;
  actor_id: string | null;
  created_at: string;
}
