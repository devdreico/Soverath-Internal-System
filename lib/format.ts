export type Tone = "neutral" | "dark" | "outline" | "success" | "danger" | "warn";

const labels: Record<string, string> = {
  active: "En curso",
  conceptual: "Conceptual",
  exploration: "En exploración",
  launching: "En lanzamiento",
  needs_review: "Por revisar",
  needs_confirmation: "Por confirmar",
  paused: "En pausa",
  planned: "Planificada",
  blocked: "Bloqueada",
  completed: "Completada",
  cancelled: "Cancelada",
  todo: "Pendiente",
  doing: "En curso",
  done: "Completada",
  in_progress: "En curso",
  coordinator: "Coordinación",
  company: "Empresa",
  brand: "Marca",
  service: "Servicio",
  concept: "Concepto",
  system: "Sistema",
  project: "Proyecto",
  channel: "Canal",
  strategy: "Estrategia",
  brandbook: "Manual de marca",
  process: "Proceso",
  note: "Nota",
  founder_confirmed: "Founder",
  public_observation: "Público",
  inferred: "Inferido",
  demo_placeholder: "Demo",
  daily: "Diaria",
  weekly: "Semanal",
  monthly: "Mensual",
  quarterly: "Trimestral",
  annual: "Anual",
  cash: "Efectivo",
  bank: "Banco",
  digital_wallet: "Billetera digital",
  receivable: "Por cobrar",
  payable: "Por pagar",
  other: "Otra",
  sale: "Venta",
  purchase: "Compra",
  expense: "Gasto",
  collection: "Cobro",
  payment: "Pago",
  transfer: "Transferencia",
  inventory: "Inventario",
  production: "Producción",
  logistics: "Logística",
  adjustment: "Ajuste",
  goal: "GOAL",
  milestone: "Hito",
  objective: "Objetivo",
  feature: "Funcionalidad",
  integration: "Integración",
  research: "Investigación",
  high: "Alta",
  normal: "Normal",
  low: "Baja",
  urgent: "Urgente",
  image: "Imagen",
  video: "Video",
  audio: "Audio",
  pdf: "PDF",
  text: "Texto",
  launch: "Lanzamiento",
  decision: "Decisión",
  internal: "Interna",
  external: "Externa",
  partner: "Aliada",
  client: "Cliente",
  unknown: "Sin clasificar",
  partially_confirmed: "Confirmación parcial",
  historical: "Histórica",
};

export function titleCase(value?: string | null) {
  if (!value) return "—";
  return labels[value] ?? value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function auditActionLabel(action: string) {
  return ({ insert: "Creó", update: "Editó", delete: "Borró" } as Record<string, string>)[action] ?? titleCase(action);
}

export function auditTypeLabel(table: string) {
  return ({
    entities: "entidad",
    entity_relationships: "relación",
    entity_documents: "documento",
    missions: "objetivo",
    projects: "proyecto",
    tasks: "tarea",
    metrics: "métrica",
    metric_values: "valor",
    internal_accounts: "cuenta",
    operation_events: "movimiento",
    resources: "archivo",
    roadmap_nodes: "hito",
    people: "persona",
    roadmap_projects: "proyecto de roadmap",
    roadmap_project_steps: "paso de roadmap",
  } as Record<string, string>)[table] ?? titleCase(table);
}

export function isOverdue(date?: string | null) {
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${date.slice(0, 10)}T00:00:00`) < today;
}

export function isToday(date?: string | null) {
  if (!date) return false;
  return date.slice(0, 10) === localDateKey();
}

export function formatDate(value?: string | null) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium" }).format(new Date(`${value.slice(0, 10)}T12:00:00`));
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function formatRelative(value: string) {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "Ahora";
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `Hace ${days} d`;
  return formatDate(value);
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatCOP(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(value));
}

export function formatNumber(value?: number | null, digits = 2) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: digits }).format(Number(value));
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || `registro-${Date.now()}`;
}

export function parseAmount(value: FormDataEntryValue | null) {
  if (value == null) return null;
  const text = String(value).replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function operationSubline(operation: { notes?: string; details?: Record<string, unknown> | null }) {
  const details = operation.details ?? {};
  const amount = details.quantity == null || details.quantity === "" ? "" : `${String(details.quantity)} ${String(details.unit ?? "")}`.trim();
  return [
    operation.notes,
    details.counterparty ? `Con ${String(details.counterparty)}` : "",
    amount,
    details.reference ? `Ref. ${String(details.reference)}` : "",
  ].filter(Boolean).join(" · ") || "—";
}

export function statusTone(status?: string | null): Tone {
  if (!status) return "neutral";
  if (["active", "doing", "founder_confirmed"].includes(status)) return "dark";
  if (["blocked", "cancelled"].includes(status)) return "danger";
  if (["completed", "done", "approved"].includes(status)) return "success";
  if (["needs_review", "needs_confirmation", "paused"].includes(status)) return "outline";
  return "neutral";
}

export function monthLabel(date = new Date()) {
  return new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric" }).format(date);
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}
