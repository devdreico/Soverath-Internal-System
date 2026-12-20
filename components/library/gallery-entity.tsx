"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, Folder, FolderPlus, Image as ImageIcon, Pencil, Plus, Search, Trash2, Upload, Video, X } from "lucide-react";
import { PageHeader, Badge, Dialog, Field, Input, Skeleton, useToast, IconButton, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useEntity, useFolders, useInvalidate, useResourceCounts, useResources, useSupabaseReady } from "@/lib/queries";
import { formatBytes, fileKind, previewPathFor, removeObjects } from "@/lib/storage";
import type { Resource, ResourceFolder } from "@/lib/types";
import { titleCase } from "@/lib/format";
import { UploadSheet } from "@/components/library/upload-sheet";
import { Lightbox } from "@/components/library/lightbox";
import { ResourceMetaDialog } from "@/components/library/resource-meta-dialog";
import { useSignedUrls } from "@/components/library/use-signed";
import s from "@/components/ui/surfaces.module.css";
import styles from "./library.module.css";

export function GalleryEntity({ slug }: { slug: string }) {
  const entity = useEntity(slug);
  const entities = useEntities();
  const entityId = entity.data?.id ?? null;
  const folders = useFolders(entityId, "gallery");
  const counts = useResourceCounts("gallery");
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();

  const [folderId, setFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [pageSize, setPageSize] = useState(48);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [folderDialog, setFolderDialog] = useState<"new" | ResourceFolder | null>(null);
  const [folderName, setFolderName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [metaResource, setMetaResource] = useState<Resource | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const resources = useResources({ entityId, area: "gallery", folderId, search: debounced, pageSize });
  const visible = resources.data ?? [];

  const imagePaths = useMemo(() => visible.flatMap((resource) => {
    if (fileKind(resource) !== "image") return [];
    return [resource.storage_path, previewPathFor(resource.storage_path)];
  }), [visible]);
  const signedUrls = useSignedUrls(imagePaths);

  const entityFolders = folders.data ?? [];
  const currentFolders = entityFolders.filter((folder) => folder.parent_folder_id === folderId);
  const folderCounts = useMemo(() => new Map((counts.data ?? []).filter((count) => count.folder_id).map((count) => [count.folder_id as string, Number(count.asset_count)])), [counts.data]);
  const rootCount = (counts.data ?? []).filter((count) => count.entity_id === entityId && !count.folder_id).reduce((total, count) => total + Number(count.asset_count), 0);
  const totalCount = (counts.data ?? []).filter((count) => count.entity_id === entityId).reduce((total, count) => total + Number(count.asset_count), 0);

  const path = useMemo(() => {
    const chain: ResourceFolder[] = [];
    let cursor = entityFolders.find((folder) => folder.id === folderId);
    while (cursor) {
      chain.unshift(cursor);
      cursor = entityFolders.find((folder) => folder.id === cursor?.parent_folder_id);
    }
    return chain;
  }, [entityFolders, folderId]);

  const previewIndex = visible.findIndex((resource) => resource.id === previewId);
  const previewResource = previewIndex >= 0 ? visible[previewIndex] : null;

  function toggleSelected(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
  }

  async function saveFolder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !entityId || !folderName.trim()) return;
    setBusy(true);
    const editing = folderDialog !== "new" && folderDialog ? folderDialog : null;
    const { error } = editing
      ? await client.from("resource_folders").update({ name: folderName.trim() }).eq("id", editing.id)
      : await client.from("resource_folders").insert({ entity_id: entityId, area: "gallery", parent_folder_id: folderId, name: folderName.trim(), category: "general" });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.folders(entityId, "gallery"), qk.resourceCounts("gallery")]);
    toast(editing ? "Carpeta renombrada." : "Carpeta creada.", "success");
    setFolderDialog(null);
    setFolderName("");
  }

  async function deleteFolder(folder: ResourceFolder) {
    if (!client) return;
    if (entityFolders.some((item) => item.parent_folder_id === folder.id)) { toast("Mueve o elimina primero las subcarpetas.", "error"); return; }
    if (!window.confirm(`¿Eliminar la carpeta “${folder.name}”? Los archivos quedarán en la raíz.`)) return;
    setBusy(true);
    const { error } = await client.from("resource_folders").delete().eq("id", folder.id);
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    if (folderId === folder.id) setFolderId(folder.parent_folder_id);
    invalidate([qk.folders(entityId!, "gallery"), ["resources"], qk.resourceCounts("gallery")]);
    toast("Carpeta eliminada; los archivos se conservaron.", "success");
  }

  async function deleteResources(items: Resource[]) {
    if (!client || !items.length) return;
    if (!window.confirm(`¿Eliminar ${items.length === 1 ? `“${items[0].name}”` : `${items.length} archivos`}? Esta acción no se puede deshacer.`)) return;
    setBusy(true);
    const objects = items.flatMap((resource) => [resource.storage_path, previewPathFor(resource.storage_path)]);
    try {
      await removeObjects(objects);
      const { error } = await client.from("resources").delete().in("id", items.map((resource) => resource.id));
      if (error) throw error;
      invalidate([["resources"], qk.resourceCounts("gallery"), ["recent-gallery"]]);
      toast(`${items.length} archivo${items.length === 1 ? "" : "s"} eliminado${items.length === 1 ? "" : "s"}.`, "success");
      clearSelection();
      setPreviewId(null);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo eliminar.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function moveResources(targetFolderId: string) {
    if (!client || !selected.size) return;
    setBusy(true);
    const { error } = await client.from("resources").update({ folder_id: targetFolderId || null }).in("id", Array.from(selected));
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([["resources"], qk.resourceCounts("gallery")]);
    toast("Archivos movidos.", "success");
    clearSelection();
  }

  if (entity.isLoading) {
    return <div className="page"><div className={s.stack}><Skeleton height={20} width={160} /><Skeleton height={44} width={300} /><div className={styles.grid}>{[0, 1, 2, 3, 4, 5].map((index) => <Skeleton key={index} height={200} />)}</div></div></div>;
  }
  if (entity.isError && entity.data === undefined) {
    return (
      <div className="page">
        <QueryFailureNotice sources={[{ label: "Entidad", query: entity }]} />
        <Link href="/galeria" className="link" style={{ display: "inline-block", marginTop: 16 }}>Volver a la galería</Link>
      </div>
    );
  }
  if (!entity.data) {
    return (
      <div className="page">
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.emptyTitle}>Entidad no encontrada.</span>
          <span className={s.emptyText}>La galería de esta entidad no está disponible.</span>
          <Link href="/galeria" className="link">Volver a la galería</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <Link href="/galeria" className={s.linkRow} style={{ marginBottom: 14 }}><ArrowLeft size={15} /> Galería</Link>
      <PageHeader
        eyebrow="Galería · entidad"
        title={entity.data.name}
        description={counts.isLoading ? "Cargando conteo de archivos…" : counts.isError && counts.data === undefined ? "Conteo de archivos no disponible." : `${totalCount} archivos en esta entidad. ${rootCount} en la raíz.`}
        meta={<Badge>{titleCase(entity.data.entity_type)}</Badge>}
        actions={
          <button type="button" className={styles.primaryButton} onClick={() => setUploadOpen(true)}>
            <Upload size={16} /> Subir archivos
          </button>
        }
      />

      <UploadSheet open={uploadOpen} onOpenChange={setUploadOpen} entityId={entity.data.id} entityName={entity.data.name} folderId={folderId} />

      <Dialog
        open={folderDialog !== null}
        onOpenChange={(open) => { if (!open) { setFolderDialog(null); setFolderName(""); } }}
        title={folderDialog === "new" ? "Nueva carpeta" : "Renombrar carpeta"}
        variant="sheet"
      >
        <form onSubmit={saveFolder} style={{ display: "grid", gap: 14 }}>
          <Field label="Nombre"><Input value={folderName} onChange={(event) => setFolderName(event.target.value)} maxLength={120} required autoFocus placeholder="Ej. Identidad visual" /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" onClick={() => { setFolderDialog(null); setFolderName(""); }} className={styles.secondaryButton}>Cancelar</button>
            <button type="submit" disabled={busy || !folderName.trim()} className={styles.primaryButton}>{busy ? "Guardando…" : "Guardar"}</button>
          </div>
        </form>
      </Dialog>

      <ResourceMetaDialog resource={metaResource} open={metaResource !== null} onOpenChange={(open) => { if (!open) setMetaResource(null); }} />

      <Lightbox
        resource={previewResource}
        onClose={() => setPreviewId(null)}
        onPrev={previewIndex > 0 ? () => setPreviewId(visible[previewIndex - 1].id) : undefined}
        onNext={previewIndex >= 0 && previewIndex < visible.length - 1 ? () => setPreviewId(visible[previewIndex + 1].id) : undefined}
        onDelete={(resource) => void deleteResources([resource])}
        onEdit={(resource) => { setPreviewId(null); setMetaResource(resource); }}
      />

      <div className={s.stack}>
        <QueryFailureNotice sources={[
          { label: "Entidades", query: entities },
          { label: "Carpetas", query: folders },
          { label: "Conteo de archivos", query: counts },
          { label: "Archivos", query: resources },
          { label: "URLs de archivos", query: signedUrls.query },
        ]} />

        <div className={s.toolbar}>
          <div className={styles.breadcrumb}>
            <button type="button" onClick={() => { setFolderId(null); clearSelection(); }} className={!path.length ? styles.breadcrumbCurrent : undefined}>Raíz</button>
            {path.map((folder) => (
              <span key={folder.id} className={s.row} style={{ gap: 5 }}>
                <ChevronRight size={13} className={styles.breadcrumbSep} />
                <button type="button" onClick={() => { setFolderId(folder.id); clearSelection(); }} className={folder.id === folderId ? styles.breadcrumbCurrent : undefined}>{folder.name}</button>
              </span>
            ))}
          </div>
          <div className={s.row} style={{ gap: 8 }}>
            <label className={s.searchBox} style={{ maxWidth: 300 }}>
              <Search size={15} color="var(--muted)" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar en esta carpeta" aria-label="Buscar archivos" />
            </label>
            <button type="button" className={styles.secondaryButton} onClick={() => { setFolderName(""); setFolderDialog("new"); }}><FolderPlus size={15} /> Carpeta</button>
          </div>
        </div>

        {currentFolders.length ? (
          <div className={styles.folderGrid}>
            {currentFolders.map((folder) => (
              <div key={folder.id} className={styles.folder}>
                <button type="button" className={s.row} style={{ gap: 10, flex: 1, minWidth: 0, border: 0, background: "transparent", textAlign: "left" }} onClick={() => { setFolderId(folder.id); clearSelection(); }}>
                  <span className={styles.folderIcon}><Folder size={17} /></span>
                  <span className={styles.folderMain}>
                    <span className={styles.folderName}>{folder.name}</span>
                    <span className={styles.tiny}>{counts.isLoading ? "Cargando…" : counts.isError && counts.data === undefined ? "Conteo no disponible" : `${folderCounts.get(folder.id) ?? 0} archivos`}</span>
                  </span>
                </button>
                <span className={styles.folderTools}>
                  <IconButton label={`Renombrar ${folder.name}`} onClick={() => { setFolderName(folder.name); setFolderDialog(folder); }}><Pencil size={14} /></IconButton>
                  <IconButton label={`Eliminar ${folder.name}`} danger onClick={() => void deleteFolder(folder)}><Trash2 size={14} /></IconButton>
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {resources.isLoading ? (
          <div className={styles.grid}>{[0, 1, 2, 3, 4, 5, 6, 7].map((index) => <Skeleton key={index} height={190} />)}</div>
        ) : resources.isError && resources.data === undefined ? null : visible.length ? (
          <div className={styles.grid}>
            {visible.map((resource) => {
              const kind = fileKind(resource);
              const source = signedUrls.urls[previewPathFor(resource.storage_path)] ?? signedUrls.urls[resource.storage_path];
              return (
                <article key={resource.id} className={`${styles.card} ${selected.has(resource.id) ? styles.cardSelected : ""}`}>
                  <button type="button" className={styles.thumb} onClick={() => (selected.size ? toggleSelected(resource.id) : setPreviewId(resource.id))} aria-label={`Abrir ${resource.name}`}>
                    {kind === "image" && source ? <img src={source} alt={resource.alt_text || resource.name} loading="lazy" /> : kind === "video" ? <Video size={26} /> : <ImageIcon size={26} />}
                    {kind === "image" && !source && signedUrls.query.isSuccess ? <span className={styles.thumbBadge}>Vista previa no disponible</span> : null}
                    {kind === "video" ? <span className={styles.thumbBadge}>Video</span> : null}
                    {selected.size ? (
                      <span className={styles.selectBox} aria-hidden>{selected.has(resource.id) ? <Check size={15} /> : null}</span>
                    ) : null}
                  </button>
                  <div className={styles.cardMeta}>
                    <span className={styles.cardName} title={resource.caption || resource.name}>{resource.caption || resource.name}</span>
                    <span className={styles.cardSub}>{formatBytes(resource.byte_size)} · {resource.mime_type?.split("/")[1]?.toUpperCase() || "Archivo"}</span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={`${s.panel} ${s.empty}`}>
            <span className={s.iconTile}><ImageIcon size={19} /></span>
            <span className={s.emptyTitle}>{debounced ? "Sin resultados." : "Carpeta vacía."}</span>
            <span className={s.emptyText}>{debounced ? "Prueba con otro término o cambia de carpeta." : "Sube archivos o crea una carpeta para organizar el contenido."}</span>
            {!debounced ? <button type="button" className={styles.primaryButton} onClick={() => setUploadOpen(true)}><Plus size={15} /> Subir archivos</button> : null}
          </div>
        )}

        {!(resources.isError && resources.data === undefined) && visible.length >= pageSize ? (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button type="button" className={styles.secondaryButton} onClick={() => setPageSize((size) => size + 48)} disabled={resources.isFetching}>
              {resources.isFetching ? "Cargando…" : "Cargar más"}
            </button>
          </div>
        ) : null}

        {selected.size ? (
          <div className={styles.bulkBar}>
            <strong>{selected.size} seleccionados</strong>
            <div className={s.row} style={{ gap: 8 }}>
              <select
                onChange={(event) => { if (event.target.value !== "__none") void moveResources(event.target.value); event.target.value = "__none"; }}
                defaultValue="__none"
                aria-label="Mover seleccionados"
                style={{ minHeight: 40, borderRadius: 9, border: "1px solid rgba(255,255,255,.3)", background: "transparent", color: "#fff", padding: "0 10px", fontSize: 12 }}
              >
                <option value="__none" disabled>Mover a…</option>
                <option value="">Raíz</option>
                {entityFolders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
              </select>
              <button type="button" onClick={() => void deleteResources(visible.filter((resource) => selected.has(resource.id)))} disabled={busy} style={{ minHeight: 40, padding: "0 12px", border: "1px solid rgba(255,255,255,.3)", borderRadius: 9, background: "transparent", color: "#ffb4b4", fontWeight: 700, fontSize: 12 }}>
                Eliminar
              </button>
              <button type="button" onClick={clearSelection} aria-label="Cancelar selección" style={{ width: 40, height: 40, display: "grid", placeItems: "center", border: 0, borderRadius: 9, background: "transparent", color: "#fff" }}><X size={17} /></button>
            </div>
          </div>
        ) : null}

        <p className={s.tiny}>{entities.isError && entities.data === undefined ? "Entidades no disponibles" : `${entities.data?.length ?? 0} entidades en la red`} · los archivos son privados y se sirven con URLs firmadas.</p>
      </div>
    </div>
  );
}
