"use client";

import { useRef, useState } from "react";
import { Check, FileUp, Trash2, Upload, X } from "lucide-react";
import { Dialog, useToast } from "@/components/ui";
import { useSupabaseReady, useInvalidate, qk } from "@/lib/queries";
import { MAX_FILE_BYTES, UPLOAD_ACCEPT, formatBytes, previewPathFor, removeObjects, storagePathFor, uploadPreview, uploadWithProgress } from "@/lib/storage";
import styles from "./library.module.css";

type QueueItem = {
  id: string;
  file: File;
  status: "waiting" | "uploading" | "done" | "error";
  progress: number;
  message?: string;
};

export function UploadSheet({
  open,
  onOpenChange,
  entityId,
  entityName,
  area = "gallery",
  folderId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityId: string;
  entityName: string;
  area?: string;
  folderId: string | null;
}) {
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function addFiles(files: FileList | File[]) {
    const items = Array.from(files).map((file) => ({
      id: crypto.randomUUID(),
      file,
      status: file.size > MAX_FILE_BYTES ? "error" as const : "waiting" as const,
      progress: 0,
      message: file.size > MAX_FILE_BYTES ? `Supera el límite de ${formatBytes(MAX_FILE_BYTES)}.` : undefined,
    }));
    setQueue((current) => [...current, ...items]);
  }

  function update(id: string, patch: Partial<QueueItem>) {
    setQueue((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  async function startUpload() {
    if (!client || busy) return;
    const pending = queue.filter((item) => item.status === "waiting");
    if (!pending.length) return;
    setBusy(true);
    let uploaded = 0;
    for (const item of pending) {
      update(item.id, { status: "uploading", progress: 0 });
      const path = storagePathFor(entityId, area, item.file.name);
      const previewPath = previewPathFor(path);
      let createdPreview = false;
      try {
        await uploadWithProgress(item.file, path, (progress) => update(item.id, { progress }));
        const preview = await uploadPreview(item.file, previewPath).catch(() => null);
        createdPreview = Boolean(preview);
        const { error } = await client.from("resources").insert({
          entity_id: entityId,
          folder_id: folderId,
          area,
          category: "general",
          name: item.file.name,
          mime_type: item.file.type || "application/octet-stream",
          byte_size: item.file.size,
          storage_path: path,
          width_px: preview?.width ?? null,
          height_px: preview?.height ?? null,
        });
        if (error) throw error;
        update(item.id, { status: "done", progress: 100, message: "Subido" });
        uploaded += 1;
      } catch (failure) {
        const uploadError = failure instanceof Error ? failure.message : "No se pudo subir.";
        try {
          await removeObjects([path, previewPath].filter((item) => item && (createdPreview || item === path)) as string[]);
          update(item.id, { status: "error", message: uploadError });
        } catch (cleanupFailure) {
          const cleanupMessage = cleanupFailure instanceof Error ? cleanupFailure.message : "No se pudieron limpiar los archivos temporales.";
          update(item.id, { status: "error", message: `${uploadError} La limpieza también falló: ${cleanupMessage}` });
        }
      }
    }
    setBusy(false);
    invalidate([["resources"], qk.resourceCounts(area), ["recent-gallery"]]);
    if (uploaded) toast(`${uploaded} archivo${uploaded === 1 ? "" : "s"} subido${uploaded === 1 ? "" : "s"}.`, "success");
  }

  const doneCount = queue.filter((item) => item.status === "done").length;
  const hasWaiting = queue.some((item) => item.status === "waiting");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          onOpenChange(next);
          if (!next) window.setTimeout(() => setQueue([]), 250);
        }
      }}
      title="Subir contenido"
      description={`${entityName} · máximo ${formatBytes(MAX_FILE_BYTES)} por archivo`}
      variant="sheet"
      footer={
        <div style={{ display: "flex", gap: 10, width: "100%", justifyContent: "flex-end" }}>
          <button type="button" onClick={() => onOpenChange(false)} disabled={busy} className={styles.secondaryButton}>Cerrar</button>
          <button type="button" onClick={() => void startUpload()} disabled={busy || !hasWaiting} className={styles.primaryButton}>
            {busy ? "Subiendo…" : `Subir ${queue.filter((item) => item.status === "waiting").length || ""}`}
          </button>
        </div>
      }
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div
          className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ""}`}
          onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false); }}
          onDrop={(event) => { event.preventDefault(); setDragging(false); if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files); }}
        >
          <span className={styles.dropIcon}><FileUp size={22} /></span>
          <div>
            <strong style={{ fontSize: 14 }}>Arrastra archivos aquí</strong>
            <p className={styles.tiny}>Imágenes, video, audio, PDF o documentos. Puedes seleccionar varios.</p>
          </div>
          <button type="button" className={styles.secondaryButton} onClick={() => inputRef.current?.click()}>
            <Upload size={15} /> Elegir archivos
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={UPLOAD_ACCEPT}
            className="sr-only"
            onChange={(event) => { if (event.currentTarget.files) addFiles(event.currentTarget.files); event.currentTarget.value = ""; }}
          />
        </div>

        {queue.length ? (
          <div className={styles.queue}>
            <div className={styles.queueHead}>
              <strong style={{ fontSize: 13 }}>{queue.length} archivos · {doneCount} listos</strong>
              <button type="button" className={styles.textButton} onClick={() => setQueue((current) => current.filter((item) => item.status !== "done"))} disabled={busy}>Limpiar listos</button>
            </div>
            {queue.map((item) => (
              <div key={item.id} className={styles.queueRow}>
                <span className={styles.queueStatus} data-status={item.status}>
                  {item.status === "done" ? <Check size={14} /> : item.status === "error" ? <X size={14} /> : <Upload size={14} />}
                </span>
                <div className={styles.queueMain}>
                  <span className={styles.queueName}>{item.file.name}</span>
                  <span className={styles.tiny}>{item.message ?? `${formatBytes(item.file.size)} · ${item.progress}%`}</span>
                  {item.status === "uploading" ? <span className={styles.progress}><span style={{ width: `${item.progress}%` }} /></span> : null}
                </div>
                {item.status !== "uploading" && item.status !== "done" ? (
                  <button type="button" className={styles.iconButton} aria-label={`Quitar ${item.file.name}`} onClick={() => setQueue((current) => current.filter((entry) => entry.id !== item.id))}>
                    <Trash2 size={15} />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
