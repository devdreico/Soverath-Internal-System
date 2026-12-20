"use client";

import { useState } from "react";
import { Dialog, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { useEntities, useInvalidate, qk, useSupabaseReady } from "@/lib/queries";
import { slugify, titleCase } from "@/lib/format";
import type { Entity } from "@/lib/types";

const types = ["coordinator", "company", "brand", "service", "concept", "system", "project", "channel"];
const statuses = ["conceptual", "exploration", "active", "launching", "paused", "needs_review"];
const provenances = ["founder_confirmed", "public_observation", "inferred", "needs_confirmation"];
const scopes = ["internal", "external", "client", "partner", "concept", "unknown"];
const ownershipStatuses = ["founder_confirmed", "partially_confirmed", "needs_confirmation", "external"];

export function EntityForm({ entity, open, onOpenChange }: { entity: Entity | "new" | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { client } = useSupabaseReady();
  const entities = useEntities();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const editing = entity !== "new" && entity ? entity : null;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    const payload = {
      name,
      slug: String(form.get("slug") || slugify(name)),
      entity_type: String(form.get("entity_type") ?? "company"),
      status: String(form.get("status") ?? "conceptual"),
      summary: String(form.get("summary") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      provenance: String(form.get("provenance") ?? "founder_confirmed"),
      source_url: String(form.get("source_url") ?? "").trim() || null,
      parent_id: form.get("parent_id") || null,
      scope: String(form.get("scope") ?? "unknown"),
      ownership_status: String(form.get("ownership_status") ?? "needs_confirmation"),
      short_name: String(form.get("short_name") ?? "").trim(),
      hierarchy_visible: form.get("hierarchy_visible") === "on",
    };
    setBusy(true);
    try {
      const { error } = editing
        ? await client.from("entities").update(payload).eq("id", editing.id)
        : await client.from("entities").insert(payload);
      if (error) throw error;
      invalidate([qk.entities, qk.entity(editing?.slug ?? payload.slug)]);
      toast(editing ? "Entidad actualizada." : "Entidad creada.", "success");
      onOpenChange(false);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo guardar la entidad.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={editing ? "Editar entidad" : "Nueva entidad"} description="Empresas, marcas, servicios, conceptos y sistemas de la red." wide>
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Nombre"><Input name="name" required maxLength={160} defaultValue={editing?.name ?? ""} autoFocus /></Field>
          <Field label="Slug" hint="URL única dentro de la red."><Input name="slug" maxLength={160} defaultValue={editing?.slug ?? ""} placeholder="se-genera-automatico" /></Field>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Tipo">
            <Select name="entity_type" defaultValue={editing?.entity_type ?? "company"}>
              {types.map((type) => <option key={type} value={type}>{titleCase(type)}</option>)}
            </Select>
          </Field>
          <Field label="Estado">
            <Select name="status" defaultValue={editing?.status ?? "conceptual"}>
              {statuses.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Resumen"><Textarea name="summary" rows={2} maxLength={400} defaultValue={editing?.summary ?? ""} placeholder="Una línea que explique qué es." /></Field>
        <Field label="Descripción"><Textarea name="description" rows={4} defaultValue={editing?.description ?? ""} placeholder="Contexto, alcance y notas." /></Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Procedencia">
            <Select name="provenance" defaultValue={editing?.provenance ?? "founder_confirmed"}>
              {provenances.map((provenance) => <option key={provenance} value={provenance}>{titleCase(provenance)}</option>)}
            </Select>
          </Field>
          <Field label="Fuente"><Input name="source_url" type="url" defaultValue={editing?.source_url ?? ""} placeholder="https://" /></Field>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Alcance">
            <Select name="scope" defaultValue={editing?.scope ?? "unknown"}>
              {scopes.map((scope) => <option key={scope} value={scope}>{titleCase(scope)}</option>)}
            </Select>
          </Field>
          <Field label="Estado de propiedad">
            <Select name="ownership_status" defaultValue={editing?.ownership_status ?? "needs_confirmation"}>
              {ownershipStatuses.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
            </Select>
          </Field>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Nombre corto"><Input name="short_name" maxLength={80} defaultValue={editing?.short_name ?? ""} /></Field>
          <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 13 }}>
            <input name="hierarchy_visible" type="checkbox" defaultChecked={editing?.hierarchy_visible ?? true} /> Visible en Jerarquía
          </label>
        </div>
        <Field label="Entidad coordinadora">
          <Select name="parent_id" defaultValue={editing?.parent_id ?? ""}>
            <option value="">Sin coordinadora principal</option>
            {(entities.data ?? []).filter((item) => item.id !== editing?.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </Field>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button type="button" onClick={() => onOpenChange(false)} style={{ minHeight: 44, padding: "0 16px", border: "1px solid var(--line)", borderRadius: 10, background: "var(--paper)", fontWeight: 700 }}>Cancelar</button>
          <button type="submit" disabled={busy} style={{ minHeight: 44, padding: "0 18px", border: 0, borderRadius: 10, background: "var(--ink)", color: "#fff", fontWeight: 700 }}>{busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear entidad"}</button>
        </div>
      </form>
    </Dialog>
  );
}
