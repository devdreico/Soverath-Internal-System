"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Download, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Dialog, Field, Input, Select, Textarea, useToast, Badge, QueryFailureNotice } from "@/components/ui";
import { qk, useAllConcepts, useEntities, useInvalidate, useSupabaseReady } from "@/lib/queries";
import { slugify, titleCase } from "@/lib/format";
import type { AiConcept } from "@/lib/types";
import s from "@/components/ui/surfaces.module.css";
import styles from "@/components/library/library.module.css";

type Draft = { id: string | null; title: string; content_md: string; tags: string; status: AiConcept["status"]; entity_id: string };

const emptyDraft: Draft = { id: null, title: "", content_md: "", tags: "", status: "draft", entity_id: "" };

export function ConceptsPanel() {
  const concepts = useAllConcepts();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const entityName = (id: string) => entities.isError && entities.data === undefined
    ? "Entidad no disponible"
    : (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Entidad no disponible";

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !draft || !draft.title.trim()) return;
    setBusy(true);
    const payload = {
      title: draft.title.trim(),
      slug: slugify(draft.title),
      content_md: draft.content_md,
      tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      status: draft.status,
      entity_id: draft.entity_id || null,
    };
    const result = draft.id
      ? await client.from("ai_concepts").update(payload).eq("id", draft.id)
      : await client.from("ai_concepts").insert(payload);
    setBusy(false);
    if (result.error) { toast(result.error.message, "error"); return; }
    invalidate([["concepts-all"], qk.concepts(draft.entity_id || "none")]);
    toast("Concepto guardado.", "success");
    setDraft(null);
  }

  async function remove(concept: AiConcept) {
    if (!client || !window.confirm(`¿Eliminar “${concept.title}” y sus versiones?`)) return;
    const { error } = await client.from("ai_concepts").delete().eq("id", concept.id);
    if (error) { toast(error.message, "error"); return; }
    invalidate([["concepts-all"]]);
    toast("Concepto eliminado.", "success");
  }

  function exportConcept(concept: AiConcept) {
    const tags = `[${concept.tags.map((tag) => JSON.stringify(tag)).join(", ")}]`;
    const markdown = `---\ntitle: ${JSON.stringify(concept.title)}\nstatus: ${concept.status}\ntags: ${tags}\nentity_id: ${concept.entity_id ?? ""}\n---\n\n${concept.content_md}`;
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${concept.slug || slugify(concept.title)}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importFile(file: File) {
    const content = await file.text();
    const title = content.match(/^#\s+(.+)$/m)?.[1]?.trim() || file.name.replace(/\.(md|markdown)$/i, "");
    setDraft({ ...emptyDraft, title, content_md: content, entity_id: (entities.data ?? [])[0]?.id ?? "" });
    setPreview(false);
    toast("Markdown importado como borrador.", "success");
  }

  return (
    <section className={s.section}>
      <div className={s.between}>
        <div><h2 className={s.sectionTitle}>Conceptos AI</h2><p className={s.sectionSub}>Contexto en Markdown para los sistemas de IA.</p></div>
        <div className={s.row}>
          <input ref={importRef} type="file" accept=".md,.markdown,text/markdown" className="sr-only" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void importFile(file); event.currentTarget.value = ""; }} />
          <button type="button" className={styles.secondaryButton} onClick={() => importRef.current?.click()}><FileUp size={15} /> Importar .md</button>
          <button type="button" className={styles.primaryButton} onClick={() => { setDraft({ ...emptyDraft, entity_id: (entities.data ?? [])[0]?.id ?? "" }); setPreview(false); }} disabled={entities.isError && entities.data === undefined}><Plus size={15} /> Nuevo</button>
        </div>
      </div>

      <QueryFailureNotice sources={[
        { label: "Conceptos AI", query: concepts },
        { label: "Entidades", query: entities },
      ]} />

      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open) setDraft(null); }} title={draft?.id ? "Editar concepto" : "Nuevo concepto"} description="Markdown que describe contexto, reglas o ideas." wide>
        {draft ? (
          <form onSubmit={save} style={{ display: "grid", gap: 13 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <Field label="Título"><Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required maxLength={240} autoFocus /></Field>
              <Field label="Entidad">
                <Select value={draft.entity_id} onChange={(event) => setDraft({ ...draft, entity_id: event.target.value })} required>
                  <option value="" disabled>Selecciona una entidad</option>
                  {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
                </Select>
              </Field>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <Field label="Etiquetas"><Input value={draft.tags} onChange={(event) => setDraft({ ...draft, tags: event.target.value })} placeholder="agentes, contexto, proceso" /></Field>
              <Field label="Estado">
                <Select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AiConcept["status"] })}>
                  <option value="draft">Borrador</option>
                  <option value="approved">Aprobado</option>
                  <option value="archived">Archivado</option>
                </Select>
              </Field>
            </div>
            <div className={s.between}>
              <span className={s.eyebrow}>Contenido Markdown</span>
              <div className={s.chipRow}>
                <button type="button" className={`${s.chip} ${!preview ? s.chipActive : ""}`} onClick={() => setPreview(false)}>Editar</button>
                <button type="button" className={`${s.chip} ${preview ? s.chipActive : ""}`} onClick={() => setPreview(true)}>Previsualizar</button>
              </div>
            </div>
            {preview ? (
              <article style={{ border: "1px solid var(--line)", borderRadius: 11, padding: 16, minHeight: 220, fontSize: 14, lineHeight: 1.7 }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft.content_md}</ReactMarkdown>
              </article>
            ) : (
              <Textarea rows={12} value={draft.content_md} onChange={(event) => setDraft({ ...draft, content_md: event.target.value })} placeholder={"# Objetivo\n\nContexto, instrucciones y límites."} />
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className={styles.secondaryButton} onClick={() => setDraft(null)}>Cancelar</button>
              <button type="submit" className={styles.primaryButton} disabled={busy || !draft.title.trim()}>{busy ? "Guardando…" : "Guardar concepto"}</button>
            </div>
          </form>
        ) : null}
      </Dialog>

      <div className={`${s.panel} ${s.panelTight}`}>
        {(concepts.data ?? []).map((concept) => (
          <div key={concept.id} className={s.listRow}>
            <div className={s.listRowMain}>
              <span className={s.listRowTitle}>{concept.title}</span>
              <span className={s.listRowMeta}>{titleCase(concept.status)} · {entityName(concept.entity_id)} · {concept.tags.join(" · ") || "Sin etiquetas"}</span>
            </div>
            <div className={s.listRowEnd}>
              <Badge tone={concept.status === "approved" ? "success" : concept.status === "archived" ? "neutral" : "outline"}>{titleCase(concept.status)}</Badge>
              <button type="button" className={styles.iconButton} onClick={() => { setDraft({ id: concept.id, title: concept.title, content_md: concept.content_md, tags: concept.tags.join(", "), status: concept.status, entity_id: concept.entity_id }); setPreview(false); }} aria-label={`Editar ${concept.title}`}><Pencil size={15} /></button>
              <button type="button" className={styles.iconButton} onClick={() => exportConcept(concept)} aria-label={`Exportar ${concept.title}`}><Download size={15} /></button>
              <button type="button" className={styles.iconButton} onClick={() => void remove(concept)} aria-label={`Eliminar ${concept.title}`}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
        {!concepts.data?.length && !concepts.isLoading && !concepts.isError ? <div className={s.empty}><span className={s.emptyTitle}>Sin conceptos.</span><span className={s.emptyText}>Crea o importa un Markdown para dar contexto a la IA.</span></div> : null}
      </div>
    </section>
  );
}
