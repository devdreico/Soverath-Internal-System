"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search } from "lucide-react";
import { PageHeader, Badge, Dialog, Field, Input, Select, Skeleton, buttonClass, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useDocuments, useEntities, useInvalidate, useSupabaseReady } from "@/lib/queries";
import { formatDate, slugify, titleCase } from "@/lib/format";
import { ConceptsPanel } from "@/components/library/concepts-panel";
import { DocumentsFiles } from "@/components/library/documents-files";
import s from "@/components/ui/surfaces.module.css";
import styles from "@/components/library/library.module.css";

export default function DocumentsPage() {
  const router = useRouter();
  const documents = useDocuments();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [tab, setTab] = useState<"files" | "uploads" | "concepts">("files");
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);

  const entityName = (id?: string | null) => {
    if (!id) return "Sin entidad";
    if (entities.isError && entities.data === undefined) return "Entidad no disponible";
    return (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Entidad no disponible";
  };
  const visible = useMemo(() => (documents.data ?? []).filter((document) => {
    if (entityFilter && document.entity_id !== entityFilter) return false;
    const term = query.trim().toLocaleLowerCase("es");
    return !term || document.title.toLocaleLowerCase("es").includes(term);
  }), [documents.data, entityFilter, query]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    if (!title) return;
    setBusy(true);
    const { data, error } = await client.from("entity_documents").insert({
      title,
      entity_id: form.get("entity_id") || null,
      document_type: String(form.get("document_type") ?? "note"),
      content: "",
      provenance: "founder_confirmed",
      seed_key: `manual-${slugify(title)}-${Date.now()}`,
    }).select("id").single();
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.documents]);
    toast("Documento creado.", "success");
    setCreating(false);
    if (data?.id) router.push(`/documentos/${data.id}`);
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Conocimiento"
        title="Documentos"
        description="Estrategia, procesos, notas y contexto en un solo lugar."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Nuevo documento</button>}
      />

      <Dialog open={creating} onOpenChange={setCreating} title="Nuevo documento" description="Elige el título y la entidad; el contenido se edita después.">
        <form onSubmit={create} style={{ display: "grid", gap: 14 }}>
          <Field label="Título"><Input name="title" required maxLength={240} autoFocus placeholder="Ej. Estrategia Q1" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Entidad">
              <Select name="entity_id" defaultValue="">
                <option value="">Sin entidad</option>
                {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </Select>
            </Field>
            <Field label="Tipo">
              <Select name="document_type" defaultValue="note">
                <option value="note">Nota</option>
                <option value="strategy">Estrategia</option>
                <option value="brandbook">Manual de marca</option>
                <option value="process">Proceso</option>
              </Select>
            </Field>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondaryButton} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primaryButton} disabled={busy}>{busy ? "Creando…" : "Crear"}</button>
          </div>
        </form>
      </Dialog>

      <div className={s.chipRow} style={{ marginBottom: 16 }}>
        <button type="button" className={`${s.chip} ${tab === "files" ? s.chipActive : ""}`} onClick={() => setTab("files")}>Documentos</button>
        <button type="button" className={`${s.chip} ${tab === "uploads" ? s.chipActive : ""}`} onClick={() => setTab("uploads")}>Archivos</button>
        <button type="button" className={`${s.chip} ${tab === "concepts" ? s.chipActive : ""}`} onClick={() => setTab("concepts")}>Conceptos AI</button>
      </div>

      {tab === "concepts" ? <ConceptsPanel /> : tab === "uploads" ? <DocumentsFiles /> : (
        <div className={s.stack}>
          <QueryFailureNotice sources={[
            { label: "Documentos", query: documents },
            { label: "Entidades", query: entities },
          ]} />

          <div className={s.toolbar}>
            <label className={s.searchBox} style={{ maxWidth: 340 }}>
              <Search size={16} color="var(--muted)" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar documento" aria-label="Buscar documentos" />
            </label>
            <Select value={entityFilter} onChange={(event) => setEntityFilter(event.target.value)} style={{ maxWidth: 240, minHeight: 44 }} aria-label="Filtrar por entidad">
              <option value="">Todas las entidades</option>
              {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
            </Select>
            <span className={s.tiny}>{documents.isLoading ? "Cargando documentos…" : documents.isError && documents.data === undefined ? "Documentos no disponibles" : `${visible.length} documentos`}</span>
          </div>

          {documents.isLoading ? (
            <div className={`${s.panel} ${s.panelTight}`}>{[0, 1, 2, 3].map((index) => <div key={index} className={s.listRow}><Skeleton height={40} /></div>)}</div>
          ) : documents.isError && documents.data === undefined ? null : visible.length ? (
            <div className={`${s.panel} ${s.panelTight}`}>
              {visible.map((document) => (
                <Link key={document.id} href={`/documentos/${document.id}`} className={s.listRow}>
                  <span className={s.iconTile}><FileText size={17} /></span>
                  <span className={s.listRowMain}>
                    <span className={s.listRowTitle}>{document.title}</span>
                    <span className={s.listRowMeta}>{titleCase(document.document_type)} · {entityName(document.entity_id)} · {formatDate(document.updated_at)}</span>
                  </span>
                  <Badge tone="outline">{titleCase(document.document_type)}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <div className={`${s.panel} ${s.empty}`}>
              <span className={s.iconTile}><FileText size={19} /></span>
              <span className={s.emptyTitle}>Sin documentos.</span>
              <span className={s.emptyText}>Crea el primero para guardar contexto del sistema.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
