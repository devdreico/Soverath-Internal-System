"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, GitFork, Network, Plus, Search } from "lucide-react";
import { PageHeader, Badge, Skeleton, buttonClass, QueryFailureNotice } from "@/components/ui";
import { useDocuments, useEntities } from "@/lib/queries";
import { statusTone, titleCase } from "@/lib/format";
import { EntityForm } from "@/components/network/entity-form";
import s from "@/components/ui/surfaces.module.css";
import styles from "./red.module.css";

const typeFilters = ["all", "company", "brand", "service", "concept", "system", "project", "channel"];

export default function RedPage() {
  const entities = useEntities();
  const documents = useDocuments();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [scope, setScope] = useState("all");
  const [form, setForm] = useState<"new" | null>(null);

  const docCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const document of documents.data ?? []) {
      if (!document.entity_id) continue;
      counts.set(document.entity_id, (counts.get(document.entity_id) ?? 0) + 1);
    }
    return counts;
  }, [documents.data]);

  const visible = (entities.data ?? []).filter((entity) => {
    if (type !== "all" && entity.entity_type !== type) return false;
    if (scope !== "all" && (entity.scope ?? "unknown") !== scope) return false;
    const term = query.trim().toLocaleLowerCase("es");
    if (!term) return true;
    return entity.name.toLocaleLowerCase("es").includes(term) || entity.summary.toLocaleLowerCase("es").includes(term);
  });

  return (
    <div className="page">
      <PageHeader
        eyebrow="Red"
        title="Entidades"
        description="El mapa vivo de Soverath: empresas, marcas, servicios, conceptos y sistemas."
        actions={
          <div className={s.row}>
            <Link href="/jerarquia" className={buttonClass("outline")}><GitFork size={16} /> Jerarquía</Link>
            <button type="button" className={buttonClass("dark")} onClick={() => setForm("new")}><Plus size={16} /> Nueva entidad</button>
          </div>
        }
      />

      <EntityForm entity="new" open={form !== null} onOpenChange={(open) => setForm(open ? "new" : null)} />

      <div className={s.stack}>
        <div className={s.toolbar}>
          <label className={s.searchBox}>
            <Search size={16} color="var(--muted)" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar entidad por nombre o resumen" aria-label="Buscar entidades" />
          </label>
          <span className={s.tiny}>{entities.isLoading ? "Cargando entidades…" : entities.isError && entities.data === undefined ? "Entidades no disponibles" : `${visible.length} de ${entities.data?.length ?? 0}`}</span>
        </div>

        <div className={s.chipRow} aria-label="Alcance de entidades">
          {[
            ["all", "Todas"],
            ["internal", "Internas"],
            ["external", "Externas"],
            ["partner", "Aliadas"],
            ["client", "Clientes"],
            ["unknown", "Sin clasificar"],
          ].map(([value, label]) => (
            <button key={value} type="button" className={`${s.chip} ${scope === value ? s.chipActive : ""}`} onClick={() => setScope(value)}>
              {label}
            </button>
          ))}
        </div>

        <div className={s.chipRow}>
          {typeFilters.map((item) => (
            <button key={item} type="button" className={`${s.chip} ${type === item ? s.chipActive : ""}`} onClick={() => setType(item)}>
              {item === "all" ? "Todas" : titleCase(item)}
            </button>
          ))}
        </div>

        <QueryFailureNotice sources={[
          { label: "Entidades", query: entities },
          { label: "Documentos", query: documents },
        ]} />

        {entities.isLoading ? (
          <div className={styles.grid}>{[0, 1, 2, 3, 4, 5].map((index) => <div key={index} className={styles.card}><Skeleton height={12} width={80} /><Skeleton height={22} width={180} /><Skeleton height={36} /></div>)}</div>
        ) : entities.isError && entities.data === undefined ? null : visible.length ? (
          <div className={styles.grid}>
            {visible.map((entity) => (
              <Link key={entity.id} href={`/red/${entity.slug}`} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={s.eyebrow}>{titleCase(entity.entity_type)}</span>
                  <Badge tone={statusTone(entity.status)}>{titleCase(entity.status)}</Badge>
                </div>
                <strong className={styles.cardTitle}>{entity.name}</strong>
                <p className={styles.cardSummary}>{entity.summary || "Sin resumen."}</p>
                <div className={styles.cardFoot}>
                  <span>{documents.isError && documents.data === undefined ? "Documentos no disponibles" : `${docCounts.get(entity.id) ?? 0} documentos`}</span>
                  <span className={s.row} style={{ gap: 6 }}>Abrir <ArrowRight size={14} /></span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className={`${s.panel} ${s.empty}`}>
            <span className={s.iconTile}><Network size={19} /></span>
            <span className={s.emptyTitle}>Sin entidades para este filtro.</span>
            <span className={s.emptyText}>Cambia el filtro o crea una entidad nueva para empezar a conectar la red.</span>
          </div>
        )}
      </div>
    </div>
  );
}
