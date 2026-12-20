"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, HardDrive, Images, Plus, Search } from "lucide-react";
import { PageHeader, Dialog, Field, Select, Skeleton, buttonClass, QueryFailureNotice } from "@/components/ui";
import { useEntities, useRecentGallery, useResourceCounts } from "@/lib/queries";
import { fileKind, formatBytes, previewPathFor } from "@/lib/storage";
import { titleCase } from "@/lib/format";
import { UploadSheet } from "@/components/library/upload-sheet";
import { useSignedUrls } from "@/components/library/use-signed";
import s from "@/components/ui/surfaces.module.css";
import styles from "./library.module.css";

export function GalleryRoot() {
  const entities = useEntities();
  const counts = useResourceCounts("gallery");
  const recent = useRecentGallery(10);
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadEntityId, setUploadEntityId] = useState<string | null>(null);

  const totals = useMemo(() => {
    const map = new Map<string, number>();
    for (const count of counts.data ?? []) {
      if (!count.entity_id) continue;
      map.set(count.entity_id, (map.get(count.entity_id) ?? 0) + Number(count.asset_count));
    }
    return map;
  }, [counts.data]);

  const totalFiles = Array.from(totals.values()).reduce((total, value) => total + value, 0);
  const visible = (entities.data ?? []).filter((entity) => {
    const term = query.trim().toLocaleLowerCase("es");
    return !term || entity.name.toLocaleLowerCase("es").includes(term);
  });
  const recentPaths = (recent.data ?? []).flatMap((resource) => [resource.storage_path, previewPathFor(resource.storage_path)]);
  const signedUrls = useSignedUrls(recentPaths);
  const uploadEntity = (entities.data ?? []).find((entity) => entity.id === uploadEntityId) ?? null;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Galería"
        title="Archivos visuales"
        description={counts.isLoading ? "Cargando conteo de archivos…" : counts.isError && counts.data === undefined ? "Conteo de archivos no disponible." : `${totalFiles} archivos privados organizados por entidad y carpeta.`}
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setPickerOpen(true)}><Plus size={16} /> Subir contenido</button>}
      />

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen} title="Subir contenido" description="Elige la entidad que recibirá los archivos." variant="sheet">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = String(new FormData(event.currentTarget).get("entity") ?? "");
            if (!value) return;
            setPickerOpen(false);
            setUploadEntityId(value);
          }}
          style={{ display: "grid", gap: 14 }}
        >
          <Field label="Entidad">
            <Select name="entity" required defaultValue="">
              <option value="" disabled>Selecciona una entidad</option>
              {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
            </Select>
          </Field>
          <p className={s.tiny}>Se subirá a la raíz de la galería de la entidad. Después puedes moverlo a una carpeta.</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" onClick={() => setPickerOpen(false)} className={styles.secondaryButton}>Cancelar</button>
            <button type="submit" className={styles.primaryButton}>Continuar</button>
          </div>
        </form>
      </Dialog>

      {uploadEntity ? (
        <UploadSheet
          open={Boolean(uploadEntity)}
          onOpenChange={(open) => { if (!open) setUploadEntityId(null); }}
          entityId={uploadEntity.id}
          entityName={uploadEntity.name}
          folderId={null}
        />
      ) : null}

      <div className={s.stack}>
        <QueryFailureNotice sources={[
          { label: "Entidades", query: entities },
          { label: "Conteo de archivos", query: counts },
          { label: "Archivos recientes", query: recent },
          { label: "URLs de archivos", query: signedUrls.query },
        ]} />

        <div className={s.toolbar}>
          <label className={s.searchBox} style={{ maxWidth: 380 }}>
            <Search size={16} color="var(--muted)" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar entidad" aria-label="Buscar entidad" />
          </label>
          <span className={s.tiny}>{entities.isLoading ? "Cargando entidades…" : entities.isError && entities.data === undefined ? "Entidades no disponibles" : `${visible.length} entidades`}</span>
        </div>

        {entities.isLoading ? (
          <div className={styles.grid}>{[0, 1, 2, 3].map((index) => <Skeleton key={index} height={200} />)}</div>
        ) : entities.isError && entities.data === undefined ? null : visible.length ? (
          <div className={styles.grid}>
            {visible.map((entity) => (
              <Link key={entity.id} href={`/galeria/${entity.slug}`} className={s.linkRow} style={{ display: "block", padding: 0 }}>
                <article className={styles.card}>
                  <div className={styles.thumb}>
                    <Images size={28} />
                    <span className={styles.thumbBadge}>{counts.isLoading ? "Cargando…" : counts.isError && counts.data === undefined ? "No disponible" : `${totals.get(entity.id) ?? 0} archivos`}</span>
                  </div>
                  <div className={styles.cardMeta}>
                    <span className={styles.cardName}>{entity.name}</span>
                    <span className={styles.cardSub}>{titleCase(entity.entity_type)} · abrir galería</span>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        ) : (
          <div className={`${s.panel} ${s.empty}`}>
            <span className={s.iconTile}><Images size={19} /></span>
            <span className={s.emptyTitle}>Sin entidades.</span>
            <span className={s.emptyText}>Crea una entidad en la Red para organizar archivos.</span>
            <Link href="/red" className={s.linkRow}>Ir a la Red</Link>
          </div>
        )}

        <section className={s.section}>
          <div className={s.between}>
            <div><h2 className={s.sectionTitle}>Recientes</h2><p className={s.sectionSub}>Últimos archivos añadidos a la galería.</p></div>
            <span className={s.tiny}><HardDrive size={13} /> almacenamiento privado</span>
          </div>
          {recent.isLoading ? (
            <div className={styles.grid}>{[0, 1, 2].map((index) => <Skeleton key={index} height={180} />)}</div>
          ) : (recent.isError && recent.data === undefined) || (entities.isError && entities.data === undefined) ? null : recent.data?.length ? (
            <div className={styles.grid}>
              {recent.data.map((resource) => {
                const source = signedUrls.urls[previewPathFor(resource.storage_path)] ?? signedUrls.urls[resource.storage_path];
                const entity = entities.isError && entities.data === undefined ? null : (entities.data ?? []).find((item) => item.id === resource.entity_id);
                return (
                  <Link key={resource.id} href={`/galeria/${entity?.slug ?? ""}`} className={s.linkRow} style={{ display: "block", padding: 0 }}>
                    <article className={styles.card}>
                      <div className={styles.thumb}>
                        {fileKind(resource) === "image" && source ? <img src={source} alt={resource.name} loading="lazy" /> : fileKind(resource) === "image" && signedUrls.query.isSuccess ? <span className={styles.thumbBadge}>Vista previa no disponible</span> : <Images size={26} />}
                      </div>
                      <div className={styles.cardMeta}>
                        <span className={styles.cardName}>{resource.name}</span>
                        <span className={styles.cardSub}>{entity?.name ?? "Sin entidad"} · {formatBytes(resource.byte_size ?? 0)}</span>
                      </div>
                    </article>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className={`${s.panel} ${s.empty}`}><span className={s.emptyText}>Todavía no hay archivos recientes.</span></div>
          )}
        </section>

        <Link href="/red" className={s.linkRow}>Administrar entidades <ArrowRight size={14} /></Link>
      </div>
    </div>
  );
}
