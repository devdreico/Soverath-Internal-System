"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, Check, Trash2 } from "lucide-react";
import { Badge, Skeleton, Select, useToast, IconButton, Button, QueryFailureNotice } from "@/components/ui";
import { qk, useDocument, useEntities, useInvalidate, useSupabaseReady } from "@/lib/queries";
import { formatDateTime, titleCase } from "@/lib/format";
import s from "@/components/ui/surfaces.module.css";
import styles from "@/components/library/library.module.css";

export default function DocumentEditorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const document = useDocument(params.id);
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [entityId, setEntityId] = useState("");
  const [documentType, setDocumentType] = useState("note");
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!document.data || loadedRef.current) return;
    loadedRef.current = true;
    setTitle(document.data.title);
    setContent(document.data.content ?? "");
    setEntityId(document.data.entity_id ?? "");
    setDocumentType(document.data.document_type);
  }, [document.data]);

  const save = useCallback(async () => {
    if (!client || !document.data) return;
    setSaving(true);
    const { error } = await client.from("entity_documents").update({
      title: title.trim() || "Sin título",
      content,
      entity_id: entityId || null,
      document_type: documentType,
    }).eq("id", document.data.id);
    setSaving(false);
    if (error) { toast(error.message, "error"); return; }
    try { window.localStorage.removeItem(`sis-draft:${document.data.id}`); } catch { /* Almacenamiento restringido. */ }
    setDirty(false);
    invalidate([qk.documents, qk.document(document.data.id)]);
    toast("Documento guardado.", "success");
  }, [client, content, document.data, documentType, entityId, invalidate, title, toast]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [save]);

  useEffect(() => {
    if (!dirty || !document.data) return;
    const timer = window.setTimeout(() => {
      try { window.localStorage.setItem(`sis-draft:${document.data!.id}`, JSON.stringify({ title, content, savedAt: new Date().toISOString() })); } catch { /* Almacenamiento restringido. */ }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [content, dirty, document.data, title]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  async function remove() {
    if (!client || !document.data) return;
    if (!window.confirm(`¿Eliminar “${document.data.title}”?`)) return;
    const { error } = await client.from("entity_documents").delete().eq("id", document.data.id);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.documents]);
    toast("Documento eliminado.", "success");
    router.push("/documentos");
  }

  if (document.isLoading) {
    return <div className="page"><div className={s.stack}><Skeleton height={20} width={180} /><Skeleton height={52} /><Skeleton height={320} /></div></div>;
  }
  if (document.isError && document.data === undefined) {
    return (
      <div className="page">
        <QueryFailureNotice sources={[{ label: "Documento", query: document }]} />
        <Link href="/documentos" className="link" style={{ display: "inline-block", marginTop: 16 }}>Volver a Documentos</Link>
      </div>
    );
  }
  if (!document.data) {
    return <div className="page"><div className={`${s.panel} ${s.empty}`}><span className={s.emptyTitle}>Documento no encontrado.</span><Link href="/documentos" className="link">Volver a Documentos</Link></div></div>;
  }

  return (
    <div className="page" style={{ maxWidth: 980 }}>
      <div className={s.between} style={{ marginBottom: 18 }}>
        <Link href="/documentos" className={s.linkRow}><ArrowLeft size={15} /> Documentos</Link>
        <div className={s.row}>
          <span className={s.tiny}>{dirty ? "Cambios sin guardar" : `Guardado · ${formatDateTime(document.data.updated_at)}`}</span>
          <Button variant="outline" onClick={() => void save()} loading={saving} disabled={!dirty}><Check size={15} /> Guardar</Button>
          <IconButton label="Eliminar documento" danger onClick={() => void remove()}><Trash2 size={17} /></IconButton>
        </div>
      </div>

      <QueryFailureNotice sources={[{ label: "Entidades", query: entities }]} />

      <input
        value={title}
        onChange={(event) => { setTitle(event.target.value); setDirty(true); }}
        aria-label="Título del documento"
        maxLength={240}
        style={{ width: "100%", border: 0, background: "transparent", outline: "none", fontSize: "clamp(28px,4.6vw,40px)", fontWeight: 800, letterSpacing: "-.05em", lineHeight: 1.1 }}
      />

      <div className={s.row} style={{ margin: "14px 0 20px", gap: 10 }}>
        <Badge tone="outline">{titleCase(documentType)}</Badge>
        <Select value={entityId} onChange={(event) => { setEntityId(event.target.value); setDirty(true); }} style={{ maxWidth: 240, minHeight: 40 }} aria-label="Entidad del documento">
          <option value="">Sin entidad</option>
          {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
        </Select>
        <Select value={documentType} onChange={(event) => { setDocumentType(event.target.value); setDirty(true); }} style={{ maxWidth: 200, minHeight: 40 }} aria-label="Tipo de documento">
          <option value="note">Nota</option>
          <option value="strategy">Estrategia</option>
          <option value="brandbook">Manual de marca</option>
          <option value="process">Proceso</option>
        </Select>
        <div className={s.chipRow} style={{ marginLeft: "auto" }}>
          <button type="button" className={`${s.chip} ${!preview ? s.chipActive : ""}`} onClick={() => setPreview(false)}>Escribir</button>
          <button type="button" className={`${s.chip} ${preview ? s.chipActive : ""}`} onClick={() => setPreview(true)}>Previsualizar</button>
        </div>
      </div>

      {preview ? (
        <article className={styles.documentPreview}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || "_Documento vacío._"}</ReactMarkdown>
        </article>
      ) : (
        <textarea
          value={content}
          onChange={(event) => { setContent(event.target.value); setDirty(true); }}
          placeholder="Escribe en Markdown o texto plano…"
          aria-label="Contenido del documento"
          style={{ width: "100%", minHeight: "58dvh", border: "1px solid var(--line)", borderRadius: 14, padding: 18, fontSize: 15, lineHeight: 1.75, background: "var(--paper)", resize: "vertical" }}
        />
      )}
    </div>
  );
}
