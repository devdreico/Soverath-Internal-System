"use client";

import { useMemo, useState } from "react";
import { Plus, ShieldCheck, UserRound } from "lucide-react";
import { PageHeader, Badge, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast, QueryFailureNotice } from "@/components/ui";
import { usePeople, useSupabaseReady, qk } from "@/lib/queries";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate, titleCase } from "@/lib/format";
import s from "@/components/ui/surfaces.module.css";
import styles from "./personas.module.css";

const relationshipLabels: Record<string, string> = {
  founder: "Founder",
  partner: "Socio",
  employee: "Empleado",
  contractor: "Contratista",
  advisor: "Asesor",
  operator: "Operador",
  supplier: "Proveedor",
  ally: "Aliado",
  collaborator: "Colaborador",
  other: "Otro",
};

export default function PersonasPage() {
  const people = usePeople();
  const { client } = useSupabaseReady();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");
    return (people.data ?? []).filter((person) => !term || [person.display_name, person.legal_name, person.role, person.email, person.phone].join(" ").toLocaleLowerCase("es").includes(term));
  }, [people.data, search]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("people").insert({
      display_name: String(form.get("display_name") ?? "").trim(),
      legal_name: String(form.get("legal_name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      relationship_type: String(form.get("relationship_type") ?? "collaborator"),
      status: String(form.get("status") ?? "pending"),
      role: String(form.get("role") ?? "").trim(),
      responsibilities: String(form.get("responsibilities") ?? "").trim(),
      notes: String(form.get("notes") ?? "").trim(),
      start_date: form.get("start_date") || null,
      end_date: form.get("end_date") || null,
      provenance: String(form.get("provenance") ?? "needs_confirmation"),
      source_url: String(form.get("source_url") ?? "").trim() || null,
      confidential: form.get("confidential") === "on",
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    void queryClient.invalidateQueries({ queryKey: qk.people });
    toast("Persona registrada.", "success");
    setCreating(false);
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gobierno"
        title="Personas"
        description="Socios, colaboradores, operadores y aliados asociados a Soverath."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Añadir persona</button>}
      />

      <Dialog open={creating} onOpenChange={setCreating} title="Nueva persona" description="Guarda una relación y su nivel de evidencia.">
        <form onSubmit={create} style={{ display: "grid", gap: 13 }}>
          <Field label="Nombre visible"><Input name="display_name" required maxLength={160} autoFocus /></Field>
          <Field label="Nombre legal"><Input name="legal_name" maxLength={160} /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Correo"><Input name="email" type="email" /></Field>
            <Field label="Teléfono"><Input name="phone" /></Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Tipo de relación">
              <Select name="relationship_type" defaultValue="collaborator">
                {Object.entries(relationshipLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select name="status" defaultValue="pending">
                <option value="pending">Pendiente</option>
                <option value="active">Activa</option>
                <option value="inactive">Inactiva</option>
                <option value="historical">Histórica</option>
              </Select>
            </Field>
          </div>
          <Field label="Rol"><Input name="role" placeholder="Ej. Coordinador técnico" /></Field>
          <Field label="Responsabilidades"><Textarea name="responsibilities" rows={3} /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Inicio"><Input name="start_date" type="date" /></Field>
            <Field label="Fin"><Input name="end_date" type="date" /></Field>
          </div>
          <Field label="Procedencia">
            <Select name="provenance" defaultValue="needs_confirmation">
              <option value="needs_confirmation">Por confirmar</option>
              <option value="founder_confirmed">Confirmada por Founder</option>
              <option value="public_observation">Observación pública</option>
              <option value="inferred">Inferida</option>
              <option value="demo_placeholder">Demo</option>
            </Select>
          </Field>
          <Field label="Fuente o documento"><Input name="source_url" type="url" placeholder="https://…" /></Field>
          <Field label="Notas privadas"><Textarea name="notes" rows={3} /></Field>
          <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 13 }}>
            <input name="confidential" type="checkbox" /> Información confidencial
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Registrar persona"}</button>
          </div>
        </form>
      </Dialog>

      <div className={styles.toolbar}>
        <Input className={styles.search} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar persona, rol o contacto" aria-label="Buscar personas" />
        <span className={s.tiny}>{people.isLoading ? "Cargando personas…" : people.isError && people.data === undefined ? "Personas no disponibles" : `${visible.length} de ${people.data?.length ?? 0} personas`}</span>
      </div>

      <QueryFailureNotice sources={[{ label: "Personas", query: people }]} />

      {people.isLoading ? (
        <div className={styles.grid}>{[0, 1, 2].map((index) => <Skeleton key={index} height={180} />)}</div>
      ) : people.isError && people.data === undefined ? null : visible.length ? (
        <div className={styles.grid}>
          {visible.map((person) => {
            const initials = person.display_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("es");
            return (
              <article key={person.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div className={styles.identity}>
                    <span className={styles.avatar}>{initials || <UserRound size={18} />}</span>
                    <span style={{ minWidth: 0 }}>
                      <strong className={styles.name}>{person.display_name}</strong>
                      <span className={styles.role}>{person.role || relationshipLabels[person.relationship_type] || "Sin rol"}</span>
                    </span>
                  </div>
                  <Badge tone={person.status === "active" ? "success" : person.status === "pending" ? "outline" : "neutral"}>{titleCase(person.status)}</Badge>
                </div>
                {person.confidential ? <span className={s.tiny}><ShieldCheck size={12} /> Información confidencial</span> : null}
                <div className={styles.meta}>
                  <div className={styles.metaItem}><span>Relación</span><strong>{relationshipLabels[person.relationship_type]}</strong></div>
                  <div className={styles.metaItem}><span>Desde</span><strong>{formatDate(person.start_date)}</strong></div>
                  <div className={styles.metaItem}><span>Correo</span><strong>{person.email || "Sin correo"}</strong></div>
                  <div className={styles.metaItem}><span>Teléfono</span><strong>{person.phone || "Sin teléfono"}</strong></div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><UserRound size={19} /></span>
          <span className={s.emptyTitle}>Sin personas registradas.</span>
          <span className={s.emptyText}>Añade socios, colaboradores, empleados y aliados con su nivel de evidencia.</span>
        </div>
      )}
    </div>
  );
}
