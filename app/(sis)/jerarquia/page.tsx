"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ImagePlus, Search, Upload } from "lucide-react";
import { PageHeader, Input, Skeleton, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useInvalidate, useRelationships, useSupabaseReady } from "@/lib/queries";
import { titleCase } from "@/lib/format";
import type { Entity } from "@/lib/types";
import s from "@/components/ui/surfaces.module.css";
import styles from "./jerarquia.module.css";

type ScopeFilter = "all" | "internal" | "external" | "unknown";

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("es");
}

export default function JerarquiaPage() {
  const entities = useEntities();
  const relationships = useRelationships();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [signedImage, setSignedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const visibleEntities = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return (entities.data ?? []).filter((entity) => {
      if (entity.is_archived || !entity.hierarchy_visible) return false;
      if (scope !== "all" && (entity.scope ?? "unknown") !== scope) return false;
      if (!term) return true;
      return [entity.name, entity.short_name, entity.slug, entity.summary].join(" ").toLocaleLowerCase("es").includes(term);
    });
  }, [entities.data, query, scope]);

  const selected = useMemo(
    () => visibleEntities.find((entity) => entity.id === selectedId) ?? visibleEntities.find((entity) => entity.slug === "soverath-holding") ?? visibleEntities[0] ?? null,
    [selectedId, visibleEntities],
  );

  useEffect(() => {
    let cancelled = false;
    async function resolveImage() {
      setSignedImage(null);
      if (!selected?.profile_image_path || !client) return;
      if (selected.profile_image_path.startsWith("/") || selected.profile_image_path.startsWith("http")) {
        setSignedImage(selected.profile_image_path);
        return;
      }
      const { data, error } = await client.storage.from("sis-private").createSignedUrl(selected.profile_image_path, 3600);
      if (!cancelled) setSignedImage(error ? null : data?.signedUrl ?? null);
    }
    void resolveImage();
    return () => { cancelled = true; };
  }, [client, selected]);

  const levels = useMemo(() => {
    const map = new Map<string, number>();
    const children = new Map<string, Entity[]>();
    const byId = new Map(visibleEntities.map((entity) => [entity.id, entity]));

    for (const entity of visibleEntities) {
      if (entity.parent_id) {
        const list = children.get(entity.parent_id) ?? [];
        list.push(entity);
        children.set(entity.parent_id, list);
      }
    }

    function depth(entity: Entity, trail = new Set<string>()): number {
      if (trail.has(entity.id)) return 0;
      trail.add(entity.id);
      if (!entity.parent_id || !byId.has(entity.parent_id)) return entity.scope === "internal" ? 1 : 3;
      const parent = byId.get(entity.parent_id);
      return parent ? depth(parent, new Set(trail)) + 1 : 1;
    }

    const holding = visibleEntities.find((entity) => entity.slug === "soverath-holding");
    if (holding) {
      map.set(holding.id, 0);
      const walk = (parent: Entity, level: number) => {
        map.set(parent.id, level);
        for (const child of children.get(parent.id) ?? []) walk(child, level + 1);
      };
      walk(holding, 0);
    }

    for (const entity of visibleEntities) {
      if (!map.has(entity.id)) map.set(entity.id, depth(entity));
    }

    const result = new Map<number, Entity[]>();
    for (const entity of visibleEntities) {
      const level = map.get(entity.id) ?? 3;
      const list = result.get(level) ?? [];
      list.push(entity);
      result.set(level, list);
    }
    for (const list of result.values()) list.sort((a, b) => (a.hierarchy_order ?? 100) - (b.hierarchy_order ?? 100) || a.name.localeCompare(b.name));
    return [...result.entries()].sort(([a], [b]) => a - b);
  }, [visibleEntities]);

  const selectedRelationships = useMemo(() => {
    if (!selected) return [];
    return (relationships.data ?? []).filter((relation) => relation.source_entity_id === selected.id || relation.target_entity_id === selected.id);
  }, [relationships.data, selected]);

  async function uploadProfile(file: File) {
    if (!client || !selected) return;
    if (!file.type.startsWith("image/")) { toast("Selecciona una imagen.", "error"); return; }
    if (file.size > 10 * 1024 * 1024) { toast("La imagen supera 10 MB.", "error"); return; }
    setUploading(true);
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `entities/${selected.id}/profile-${Date.now()}.${extension}`;
    const { error: uploadError } = await client.storage.from("sis-private").upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) { setUploading(false); toast(uploadError.message, "error"); return; }
    const { error } = await client.from("entities").update({
      profile_image_path: path,
      profile_image_alt: `Perfil de ${selected.name}`,
    }).eq("id", selected.id);
    setUploading(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.entities]);
    toast("Imagen de perfil actualizada.", "success");
  }

  function EntityNode({ entity }: { entity: Entity }) {
    const scopeLabel = entity.scope === "internal" ? "Interna" : entity.scope === "external" ? "Externa" : titleCase(entity.scope);
    const pending = entity.ownership_status === "needs_confirmation" || entity.provenance === "needs_confirmation";
    return (
      <button
        type="button"
        className={`${styles.node} ${entity.scope === "internal" ? styles.nodeInternal : styles.nodeExternal} ${pending ? styles.nodePending : ""} ${selected?.id === entity.id ? styles.nodeActive : ""}`}
        onClick={() => setSelectedId(entity.id)}
        aria-label={`Abrir ${entity.name}`}
      >
        <span className={styles.avatar}>
          {entity.profile_image_path && signedImage && selected?.id === entity.id
            ? <img src={signedImage} alt={entity.profile_image_alt || `Perfil de ${entity.name}`} />
            : initials(entity.short_name || entity.name)}
        </span>
        <span className={styles.nodeText}>
          <strong className={styles.nodeName}>{entity.short_name || entity.name}</strong>
          <span className={styles.nodeMeta}>{scopeLabel} · {titleCase(entity.status)}</span>
        </span>
      </button>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gobierno"
        title="Jerarquía"
        description="Mapa piramidal de coordinadoras internas, empresas externas y relaciones pendientes."
      />

      <div className={styles.toolbar}>
        <div className={styles.filters}>
          {([
            ["all", "Todo"],
            ["internal", "Internas"],
            ["external", "Externas"],
            ["unknown", "Sin clasificar"],
          ] as const).map(([value, label]) => (
            <button key={value} type="button" className={`${s.chip} ${scope === value ? s.chipActive : ""}`} onClick={() => setScope(value)}>{label}</button>
          ))}
        </div>
        <label className={styles.search}>
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar nodo" aria-label="Buscar en Jerarquía" />
        </label>
      </div>

      <div className={styles.legend} style={{ marginBottom: 12 }}>
        <span className={styles.legendItem}><span className={styles.legendLine} /> Confirmada</span>
        <span className={styles.legendItem}><span className={`${styles.legendLine} ${styles.legendDashed}`} /> Por confirmar</span>
        <span className={s.tiny}>{entities.isLoading ? "Cargando nodos…" : entities.isError && entities.data === undefined ? "Nodos no disponibles" : `${visibleEntities.length} nodos visibles`}</span>
      </div>

      <QueryFailureNotice sources={[
        { label: "Entidades", query: entities },
        { label: "Relaciones", query: relationships },
      ]} />

      {entities.isLoading ? (
        <div className={styles.layout}><Skeleton height={620} /><Skeleton height={400} /></div>
      ) : entities.isError && entities.data === undefined ? null : visibleEntities.length ? (
        <div className={styles.layout}>
          <section className={styles.canvas} aria-label="Mapa piramidal de entidades">
            <div className={styles.canvasInner}>
              {levels.map(([level, entitiesAtLevel]) => (
                <div key={level} className={styles.level}>
                  <span className={styles.levelLabel}>{level === 0 ? "Raíz" : `Nivel ${level}`}</span>
                  {entitiesAtLevel.map((entity) => <EntityNode key={entity.id} entity={entity} />)}
                </div>
              ))}
            </div>
          </section>

          {selected ? (
            <aside className={styles.detail}>
              <header className={styles.detailHead}>
                <div className={styles.detailIdentity}>
                  <span className={`${styles.avatar} ${styles.detailAvatar}`}>
                    {selected.profile_image_path && signedImage
                      ? <img src={signedImage} alt={selected.profile_image_alt || `Perfil de ${selected.name}`} />
                      : initials(selected.short_name || selected.name)}
                  </span>
                  <div>
                    <span className={s.eyebrow}>{titleCase(selected.entity_type)}</span>
                    <h2 className={styles.detailName}>{selected.name}</h2>
                  </div>
                </div>
              </header>
              <div className={styles.detailBody}>
                <dl style={{ margin: 0 }}>
                  <div className={styles.detailRow}><dt>Alcance</dt><dd>{titleCase(selected.scope ?? "unknown")}</dd></div>
                  <div className={styles.detailRow}><dt>Estado</dt><dd>{titleCase(selected.status)}</dd></div>
                  <div className={styles.detailRow}><dt>Propiedad</dt><dd>{titleCase(selected.ownership_status ?? "needs_confirmation")}</dd></div>
                  <div className={styles.detailRow}><dt>Procedencia</dt><dd>{titleCase(selected.provenance)}</dd></div>
                  <div className={styles.detailRow}><dt>Relaciones</dt><dd>{relationships.isError && relationships.data === undefined ? "No disponibles" : selectedRelationships.length}</dd></div>
                </dl>
                {selected.summary ? <p className={s.tiny} style={{ lineHeight: 1.55 }}>{selected.summary}</p> : null}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadProfile(file);
                    event.target.value = "";
                  }}
                />
                <div className={`${styles.detailActions} ${uploading ? styles.uploading : ""}`}>
                  <button type="button" className={styles.secondary} onClick={() => fileRef.current?.click()}><ImagePlus size={15} /> Foto de perfil</button>
                  <button type="button" className={styles.primary} onClick={() => router.push(`/red/${selected.slug}`)}>Abrir entidad <ArrowUpRight size={15} /></button>
                </div>
                {selected.parent_id ? <button type="button" className={styles.secondary} onClick={() => {
                  const parent = visibleEntities.find((entity) => entity.id === selected?.parent_id);
                  if (parent) setSelectedId(parent.id);
                }}><Upload size={15} /> Subir al coordinador</button> : null}
              </div>
            </aside>
          ) : null}
        </div>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><Search size={19} /></span>
          <span className={s.emptyTitle}>Sin nodos visibles.</span>
          <span className={s.emptyText}>Cambia los filtros o clasifica entidades desde `/red`.</span>
        </div>
      )}
    </div>
  );
}
