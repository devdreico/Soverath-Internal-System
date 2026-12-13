"use client";

import { useState } from "react";
import { CalendarPlus, FileText, Lightbulb, Wallet } from "lucide-react";
import { Dialog, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { useEntities, useInvalidate, qk } from "@/lib/queries";
import { useSupabaseReady } from "@/lib/queries";
import { localDateKey, parseAmount, slugify } from "@/lib/format";

type Mode = "task" | "operation" | "idea" | "document";

const options: { mode: Mode; label: string; icon: typeof CalendarPlus }[] = [
  { mode: "task", label: "Tarea", icon: CalendarPlus },
  { mode: "operation", label: "Movimiento", icon: Wallet },
  { mode: "idea", label: "Idea", icon: Lightbulb },
  { mode: "document", label: "Documento", icon: FileText },
];

export function QuickCapture({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { client } = useSupabaseReady();
  const entities = useEntities();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("task");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      if (mode === "task") {
        const { error } = await client.from("tasks").insert({
          title: String(form.get("title") ?? "").trim(),
          notes: String(form.get("notes") ?? "").trim(),
          priority: String(form.get("priority") ?? "normal"),
          due_date: form.get("due_date") || null,
          entity_id: form.get("entity_id") || null,
          mission_id: form.get("mission_id") || null,
          status: "todo",
        });
        if (error) throw error;
        invalidate([qk.tasks]);
      }
      if (mode === "operation") {
        const { error } = await client.from("operation_events").insert({
          event_type: String(form.get("event_type") ?? "expense"),
          title: String(form.get("title") ?? "").trim(),
          occurred_on: String(form.get("occurred_on") ?? localDateKey()),
          amount_cop: parseAmount(form.get("amount")),
          account_id: form.get("account_id") || null,
          entity_id: form.get("entity_id") || null,
          account_effect: String(form.get("account_effect") ?? "none"),
          notes: String(form.get("notes") ?? "").trim(),
          details: {},
        });
        if (error) throw error;
        invalidate([qk.operations, qk.accountBalances]);
      }
      if (mode === "idea") {
        const { error } = await client.from("system_ideas").insert({
          title: String(form.get("title") ?? "").trim(),
          description: String(form.get("description") ?? "").trim(),
          idea_type: "system",
          status: "inbox",
          impact: Number(form.get("impact") ?? 3),
          effort: Number(form.get("effort") ?? 3),
          entity_id: form.get("entity_id") || null,
        });
        if (error) throw error;
        invalidate([qk.systemIdeas]);
      }
      if (mode === "document") {
        const title = String(form.get("title") ?? "").trim();
        const { error } = await client.from("entity_documents").insert({
          entity_id: form.get("entity_id") || null,
          title,
          document_type: String(form.get("document_type") ?? "note"),
          content: String(form.get("content") ?? ""),
          provenance: "founder_confirmed",
          seed_key: `manual-${slugify(title)}-${Date.now()}`,
        });
        if (error) throw error;
        invalidate([qk.documents]);
      }
      toast("Guardado.", "success");
      onOpenChange(false);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo guardar.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Captura rápida" description="Registra algo sin cambiar de contexto." variant="sheet">
      <div style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8 }}>
          {options.map((option) => (
            <button
              key={option.mode}
              type="button"
              onClick={() => setMode(option.mode)}
              style={{
                display: "flex", alignItems: "center", gap: 9, minHeight: 46, padding: "0 12px",
                border: `1px solid ${mode === option.mode ? "var(--ink)" : "var(--line)"}`,
                borderRadius: 11, background: mode === option.mode ? "var(--soft)" : "var(--paper)",
                fontSize: 13, fontWeight: 700,
              }}
            >
              <option.icon size={17} /> {option.label}
            </button>
          ))}
        </div>

        <form key={mode} onSubmit={submit} style={{ display: "grid", gap: 13 }}>
          <Field label="Título">
            <Input name="title" required maxLength={240} placeholder={mode === "idea" ? "Idea de sistema" : mode === "document" ? "Nombre del documento" : "¿Qué hay que registrar?"} autoFocus />
          </Field>

          {mode === "task" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Fecha límite"><Input name="due_date" type="date" /></Field>
                <Field label="Prioridad">
                  <Select name="priority" defaultValue="normal">
                    <option value="low">Baja</option>
                    <option value="normal">Normal</option>
                    <option value="high">Alta</option>
                    <option value="urgent">Urgente</option>
                  </Select>
                </Field>
              </div>
              <Field label="Entidad">
                <Select name="entity_id" defaultValue="">
                  <option value="">Sin entidad</option>
                  {entities.data?.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
                </Select>
              </Field>
              <Field label="Notas"><Textarea name="notes" rows={3} placeholder="Detalle opcional" /></Field>
            </>
          )}

          {mode === "operation" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Tipo">
                  <Select name="event_type" defaultValue="expense">
                    <option value="sale">Venta</option>
                    <option value="purchase">Compra</option>
                    <option value="expense">Gasto</option>
                    <option value="collection">Cobro</option>
                    <option value="payment">Pago</option>
                    <option value="adjustment">Ajuste</option>
                  </Select>
                </Field>
                <Field label="Efecto">
                  <Select name="account_effect" defaultValue="decrease">
                    <option value="increase">Ingreso</option>
                    <option value="decrease">Egreso</option>
                    <option value="none">Sin efecto</option>
                  </Select>
                </Field>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Monto COP"><Input name="amount" inputMode="numeric" placeholder="0" /></Field>
                <Field label="Fecha"><Input name="occurred_on" type="date" defaultValue={localDateKey()} /></Field>
              </div>
              <Field label="Entidad">
                <Select name="entity_id" defaultValue="">
                  <option value="">Sin entidad</option>
                  {entities.data?.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
                </Select>
              </Field>
            </>
          )}

          {mode === "idea" && (
            <>
              <Field label="Descripción"><Textarea name="description" rows={4} placeholder="Qué resuelve y por qué importa" /></Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Impacto (1-5)"><Input name="impact" type="number" min={1} max={5} defaultValue={3} /></Field>
                <Field label="Esfuerzo (1-5)"><Input name="effort" type="number" min={1} max={5} defaultValue={3} /></Field>
              </div>
              <Field label="Entidad">
                <Select name="entity_id" defaultValue="">
                  <option value="">Sin entidad</option>
                  {entities.data?.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
                </Select>
              </Field>
            </>
          )}

          {mode === "document" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Tipo">
                  <Select name="document_type" defaultValue="note">
                    <option value="note">Nota</option>
                    <option value="strategy">Estrategia</option>
                    <option value="brandbook">Manual de marca</option>
                    <option value="process">Proceso</option>
                  </Select>
                </Field>
                <Field label="Entidad">
                  <Select name="entity_id" defaultValue="">
                    <option value="">Sin entidad</option>
                    {entities.data?.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Contenido"><Textarea name="content" rows={6} placeholder="Markdown o texto" /></Field>
            </>
          )}

          <button type="submit" disabled={busy} style={{ minHeight: 46, border: 0, borderRadius: 11, background: "var(--ink)", color: "#fff", fontWeight: 700, fontSize: 14 }}>
            {busy ? "Guardando…" : "Guardar"}
          </button>
        </form>
      </div>
    </Dialog>
  );
}
