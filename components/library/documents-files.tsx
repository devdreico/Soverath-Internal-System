"use client";

import { useState } from "react";
import { Download, FileText, Plus, Trash2, Upload } from "lucide-react";
import { Badge, Select, Skeleton, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useInvalidate, useResources, useSupabaseReady } from "@/lib/queries";
import { downloadResource, fileKind, formatBytes, previewPathFor, removeObjects } from "@/lib/storage";
import { formatDate } from "@/lib/format";
import type { Resource } from "@/lib/types";
import { UploadSheet } from "@/components/library/upload-sheet";
import s from "@/components/ui/surfaces.module.css";
import styles from "./library.module.css";

const kindLabels: Record<string, string> = { image: "Imagen", video: "Video", audio: "Audio", pdf: "PDF", text: "Texto", other: "Archivo" };

export function DocumentsFiles() {
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [entityId, setEntityId] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected = entityId || (entities.data ?? [])[0]?.id || "";
  const entity = (entities.data ?? []).find((item) => item.id === selected) ?? null;
  const resources = useResources({ entityId: selected || null, area: "documents", folderId: null, pageSize: 100 });

  async function remove(resource: Resource) {
    if (!client || !window.confirm(`¿Eliminar “${resource.name}”?`)) return;
    setBusy(true);
    try {
      await removeObjects([resource.storage_path, previewPathFor(resource.storage_path)]);
      const { error } = await client.from("resources").delete().eq("id", resource.id);
      if (error) throw error;
      invalidate([["resources"], qk.resourceCounts("documents")]);
      toast("Archivo eliminado.", "success");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo eliminar.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function download(resource: Resource) {
    try {
      await downloadResource(resource);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo descargar el archivo.", "error");
    }
  }

  return (
    <div className={s.stack}>
      <div className={s.toolbar}>
        <Select value={selected} onChange={(event) => setEntityId(event.target.value)} style={{ maxWidth: 280, minHeight: 44 }} aria-label="Entidad de los archivos">
          {(entities.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </Select>
        <button type="button" className={styles.primaryButton} onClick={() => setUploadOpen(true)} disabled={!entity}><Plus size={15} /> Subir archivo</button>
        <span className={s.tiny}>{resources.isLoading ? "Cargando archivos…" : resources.isError && resources.data === undefined ? "Archivos no disponibles" : `${resources.data?.length ?? 0} archivos en la raíz`}</span>
      </div>

      <QueryFailureNotice sources={[
        { label: "Entidades", query: entities },
        { label: "Archivos", query: resources },
      ]} />

      {entity ? (
        <UploadSheet open={uploadOpen} onOpenChange={setUploadOpen} entityId={entity.id} entityName={entity.name} area="documents" folderId={null} />
      ) : null}

      {entities.isLoading || resources.isLoading ? (
        <div className={`${s.panel} ${s.panelTight}`}>{[0, 1, 2].map((index) => <div key={index} className={s.listRow}><Skeleton height={34} /></div>)}</div>
      ) : (entities.isError && entities.data === undefined) || (resources.isError && resources.data === undefined) ? null : !entity ? (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.emptyTitle}>No hay entidades para asociar archivos.</span>
          <span className={s.emptyText}>Crea una entidad en la Red antes de subir documentos.</span>
        </div>
      ) : resources.data?.length ? (
        <div className={`${s.panel} ${s.panelTight}`}>
          {resources.data.map((resource) => (
            <div key={resource.id} className={s.listRow}>
              <span className={s.iconTile}><FileText size={17} /></span>
              <span className={s.listRowMain}>
                <span className={s.listRowTitle}>{resource.caption || resource.name}</span>
                <span className={s.listRowMeta}>{formatBytes(resource.byte_size)} · {resource.mime_type || "Archivo"} · {formatDate(resource.created_at)}</span>
              </span>
              <div className={s.listRowEnd}>
                <Badge tone="outline">{kindLabels[fileKind(resource)] ?? "Archivo"}</Badge>
                <button type="button" className={styles.iconButton} onClick={() => void download(resource)} aria-label={`Descargar ${resource.name}`}><Download size={15} /></button>
                <button type="button" className={styles.iconButton} onClick={() => void remove(resource)} disabled={busy} aria-label={`Eliminar ${resource.name}`}><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><Upload size={19} /></span>
          <span className={s.emptyTitle}>Sin archivos.</span>
          <span className={s.emptyText}>Sube PDFs, contratos u hojas de cálculo para esta entidad.</span>
        </div>
      )}
    </div>
  );
}
