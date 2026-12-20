"use client";

import { useMemo, useState } from "react";
import { BarChart3, Plus, TrendingUp } from "lucide-react";
import { PageHeader, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useInvalidate, useMetricValues, useMetrics, useSupabaseReady } from "@/lib/queries";
import { formatDate, formatNumber, localDateKey, titleCase } from "@/lib/format";
import type { Metric } from "@/lib/types";
import s from "@/components/ui/surfaces.module.css";
import styles from "./metricas.module.css";

function Sparkline({ values, unavailable = false, loading = false }: { values: number[]; unavailable?: boolean; loading?: boolean }) {
  if (loading) {
    return <div className={styles.sparkEmpty}>Cargando registros…</div>;
  }
  if (unavailable) {
    return <div className={styles.sparkEmpty}>Registros no disponibles</div>;
  }
  if (values.length < 2) {
    return <div className={styles.sparkEmpty}>Necesita al menos 2 registros</div>;
  }
  const width = 180;
  const height = 48;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - ((value - min) / range) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={styles.spark} role="img" aria-label={`Tendencia: ${values.join(", ")}`}>
      <polyline points={points.join(" ")} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default function MetricasPage() {
  const metrics = useMetrics();
  const values = useMetricValues();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [valueFor, setValueFor] = useState<Metric | null>(null);
  const [busy, setBusy] = useState(false);

  const entityName = (id?: string | null) => {
    if (!id) return "Sin entidad";
    if (entities.isError && entities.data === undefined) return "Entidad no disponible";
    return (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Entidad no disponible";
  };
  const valuesByMetric = useMemo(() => {
    const map = new Map<string, { value: number; recorded_on: string }[]>();
    for (const value of values.data ?? []) {
      const list = map.get(value.metric_id) ?? [];
      list.push({ value: Number(value.value), recorded_on: value.recorded_on });
      map.set(value.metric_id, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.recorded_on.localeCompare(b.recorded_on));
    return map;
  }, [values.data]);

  async function createMetric(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("metrics").insert({
      name: String(form.get("name") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      unit: String(form.get("unit") ?? "").trim(),
      frequency: String(form.get("frequency") ?? "monthly"),
      target_value: form.get("target_value") || null,
      entity_id: form.get("entity_id") || null,
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.metrics]);
    toast("Métrica creada.", "success");
    setCreating(false);
  }

  async function addValue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !valueFor) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("metric_values").insert({
      metric_id: valueFor.id,
      value: Number(form.get("value") ?? 0),
      note: String(form.get("note") ?? "").trim(),
      recorded_on: String(form.get("recorded_on") ?? localDateKey()),
      provenance: "founder_confirmed",
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.metricValues]);
    toast("Valor registrado.", "success");
    setValueFor(null);
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Medición"
        title="Métricas"
        description="Indicadores con historial y meta. Lo que no se mide, no se decide."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Nueva métrica</button>}
      />

      <QueryFailureNotice sources={[
        { label: "Métricas", query: metrics },
        { label: "Valores de métricas", query: values },
        { label: "Entidades", query: entities },
      ]} />

      <Dialog open={creating} onOpenChange={setCreating} title="Nueva métrica" description="Define el indicador y su meta.">
        <form onSubmit={createMetric} style={{ display: "grid", gap: 13 }}>
          <Field label="Nombre"><Input name="name" required maxLength={160} autoFocus placeholder="Ej. Ingresos mensuales" /></Field>
          <Field label="Descripción"><Textarea name="description" rows={2} placeholder="Qué mide y cómo se calcula" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Unidad"><Input name="unit" maxLength={40} placeholder="COP, clientes, %" /></Field>
            <Field label="Frecuencia">
              <Select name="frequency" defaultValue="monthly">
                <option value="daily">Diaria</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensual</option>
                <option value="quarterly">Trimestral</option>
                <option value="annual">Anual</option>
              </Select>
            </Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Meta"><Input name="target_value" type="number" step="any" placeholder="0" /></Field>
            <Field label="Entidad">
              <Select name="entity_id" defaultValue="">
                <option value="">Sin entidad</option>
                {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </Select>
            </Field>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Creando…" : "Crear métrica"}</button>
          </div>
        </form>
      </Dialog>

      <Dialog open={valueFor !== null} onOpenChange={(open) => { if (!open) setValueFor(null); }} title="Registrar valor" description={valueFor ? `${valueFor.name} · ${valueFor.unit || "sin unidad"}` : undefined} variant="sheet">
        <form onSubmit={addValue} style={{ display: "grid", gap: 13 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Valor"><Input name="value" type="number" step="any" required autoFocus placeholder="0" /></Field>
            <Field label="Fecha"><Input name="recorded_on" type="date" defaultValue={localDateKey()} required /></Field>
          </div>
          <Field label="Nota"><Input name="note" maxLength={240} placeholder="Contexto del dato" /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setValueFor(null)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Registrar"}</button>
          </div>
        </form>
      </Dialog>

      {metrics.isLoading ? (
        <div className={styles.grid}>{[0, 1, 2, 3].map((index) => <Skeleton key={index} height={190} />)}</div>
      ) : metrics.isError && metrics.data === undefined ? null : metrics.data?.length ? (
        <div className={styles.grid}>
          {metrics.data.map((metric) => {
            const history = valuesByMetric.get(metric.id) ?? [];
            const recent = history.slice(-12);
            const valuesUnavailable = values.isError && values.data === undefined;
            const latest = valuesUnavailable ? undefined : history.at(-1);
            const previous = history.at(-2);
            const delta = latest && previous ? latest.value - previous.value : null;
            return (
              <article key={metric.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={s.eyebrow}>{entityName(metric.entity_id)}</span>
                  <span className={s.tiny}>{titleCase(metric.frequency)}</span>
                </div>
                <strong className={styles.cardTitle}>{metric.name}</strong>
                <div className={styles.valueRow}>
                  <span className={styles.value}>{values.isLoading ? "…" : latest ? formatNumber(latest.value) : "—"}</span>
                  <span className={s.tiny}>{metric.unit}</span>
                  {delta != null ? (
                    <span className={`${s.tiny} ${delta >= 0 ? s.positive : s.negative}`}><TrendingUp size={12} /> {delta >= 0 ? "+" : ""}{formatNumber(delta)}</span>
                  ) : null}
                </div>
                <Sparkline values={recent.map((item) => item.value)} unavailable={valuesUnavailable} loading={values.isLoading} />
                <div className={styles.cardFoot}>
                  <span className={s.tiny}>{values.isLoading ? "Cargando registros…" : valuesUnavailable ? "Registros no disponibles" : latest ? `Último: ${formatDate(latest.recorded_on)}` : "Sin registros"}</span>
                  <span className={s.tiny}>Meta {metric.target_value != null ? formatNumber(metric.target_value) : "—"}</span>
                </div>
                <button type="button" className={styles.addValue} onClick={() => setValueFor(metric)}><Plus size={14} /> Registrar valor</button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><BarChart3 size={19} /></span>
          <span className={s.emptyTitle}>Sin métricas.</span>
          <span className={s.emptyText}>Crea un indicador y empieza a registrar valores con fecha.</span>
        </div>
      )}
    </div>
  );
}
