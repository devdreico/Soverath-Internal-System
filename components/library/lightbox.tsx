"use client";

import { useEffect, useState } from "react";
import { ArrowDownToLine, ChevronLeft, ChevronRight, Pencil, Trash2, X } from "lucide-react";
import type { Resource } from "@/lib/types";
import { getSupabase } from "@/lib/supabase";
import { BUCKET, fileKind, formatBytes, signedUrlFor, downloadResource } from "@/lib/storage";
import { useToast } from "@/components/ui";
import styles from "./library.module.css";
import s from "@/components/ui/surfaces.module.css";

export function Lightbox({
  resource,
  onClose,
  onPrev,
  onNext,
  onDelete,
  onEdit,
}: {
  resource: Resource | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDelete: (resource: Resource) => void;
  onEdit: (resource: Resource) => void;
}) {
  const [url, setUrl] = useState<string>("");
  const [text, setText] = useState<string>("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  async function download() {
    if (!resource) return;
    try {
      await downloadResource(resource);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo descargar el archivo.", "error");
    }
  }

  useEffect(() => {
    if (!resource) return;
    let active = true;
    setUrl("");
    setText("");
    setError("");
    setLoading(true);
    const kind = fileKind(resource);
    void (async () => {
      try {
        if (kind === "text") {
          const { data, error: downloadError } = await getSupabase().storage.from(BUCKET).download(resource.storage_path);
          if (downloadError) throw downloadError;
          if (active) setText(await data.text());
        } else if (kind !== "other") {
          const signed = await signedUrlFor(resource.storage_path, 3600);
          if (active) setUrl(signed);
        }
      } catch (failure) {
        if (active) setError(failure instanceof Error ? failure.message : "No se pudo abrir el archivo.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [resource]);

  useEffect(() => {
    if (!resource) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onPrev?.();
      if (event.key === "ArrowRight") onNext?.();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, onNext, onPrev, resource]);

  if (!resource) return null;
  const kind = fileKind(resource);

  return (
    <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={`Vista de ${resource.name}`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <header className={styles.lightboxHead}>
        <div className={styles.lightboxTitle}>
          <strong>{resource.caption || resource.name}</strong>
          <span>{resource.mime_type || "Formato desconocido"} · {formatBytes(resource.byte_size)}</span>
        </div>
        <div className={s.row} style={{ gap: 4 }}>
          {onPrev ? <button type="button" className={styles.lightboxButton} onClick={onPrev} aria-label="Anterior"><ChevronLeft size={20} /></button> : null}
          {onNext ? <button type="button" className={styles.lightboxButton} onClick={onNext} aria-label="Siguiente"><ChevronRight size={20} /></button> : null}
          <button type="button" className={styles.lightboxButton} onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
        </div>
      </header>

      <div className={styles.lightboxStage}>
        {loading ? <span className={s.tiny}>Cargando…</span> : null}
        {error ? <p role="alert" className={s.emptyText}>{error}</p> : null}
        {!loading && !error && kind === "image" && url ? <img src={url} alt={resource.alt_text || resource.name} className={styles.lightboxMedia} /> : null}
        {!loading && !error && kind === "video" && url ? <video src={url} controls playsInline className={styles.lightboxMedia} /> : null}
        {!loading && !error && kind === "audio" && url ? <audio src={url} controls style={{ width: "min(520px, 100%)" }} /> : null}
        {!loading && !error && kind === "pdf" && url ? <iframe title={resource.name} src={url} className={styles.lightboxFrame} /> : null}
        {!loading && !error && kind === "text" ? <pre className={styles.lightboxText}>{text}</pre> : null}
        {!loading && !error && kind === "other" ? (
          <div className={s.empty}><span className={s.emptyTitle}>Sin vista previa</span><span className={s.emptyText}>Este formato no se puede previsualizar. Descárgalo para abrirlo.</span></div>
        ) : null}
      </div>

      <footer className={styles.lightboxFoot}>
        <div className={styles.lightboxMeta}>
          {resource.alt_text ? <span>{resource.alt_text}</span> : null}
          {resource.width_px && resource.height_px ? <span>{resource.width_px} × {resource.height_px}px</span> : null}
        </div>
        <div className={s.row} style={{ gap: 8 }}>
          <button type="button" className={styles.lightboxAction} onClick={() => void download()}><ArrowDownToLine size={16} /> Descargar</button>
          <button type="button" className={styles.lightboxAction} onClick={() => onEdit(resource)}><Pencil size={16} /> Editar</button>
          <button type="button" className={`${styles.lightboxAction} ${styles.dangerAction}`} onClick={() => onDelete(resource)}><Trash2 size={16} /> Eliminar</button>
        </div>
      </footer>
    </div>
  );
}
