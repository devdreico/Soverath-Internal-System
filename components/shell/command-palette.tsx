"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Dialog, Input } from "@/components/ui";
import { allNav } from "@/lib/nav";
import { useEntities } from "@/lib/queries";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const entities = useEntities();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    const nav = allNav
      .filter((item) => !term || item.label.toLocaleLowerCase("es").includes(term))
      .map((item) => ({ kind: "nav" as const, id: item.href, label: item.label, hint: "Vista", href: item.href }));
    const entity = (entities.data ?? [])
      .filter((item) => !term || item.name.toLocaleLowerCase("es").includes(term))
      .slice(0, 8)
      .map((item) => ({ kind: "entity" as const, id: item.id, label: item.name, hint: "Entidad", href: `/red/${item.slug}` }));
    return [...nav, ...entity].slice(0, 12);
  }, [entities.data, query]);

  function go(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Buscar en SIS" description="Vistas y entidades. Enter para abrir.">
      <div style={{ display: "grid", gap: 12 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--line)", borderRadius: 11, padding: "0 12px" }}>
          <Search size={17} color="var(--muted)" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && results[0]) go(results[0].href);
            }}
            placeholder="Buscar vista o entidad…"
            style={{ border: 0, boxShadow: "none", paddingLeft: 0 }}
          />
        </label>
        <div style={{ display: "grid", gap: 2, maxHeight: 360, overflowY: "auto" }}>
          {results.map((result) => (
            <button
              key={`${result.kind}-${result.id}`}
              type="button"
              onClick={() => go(result.href)}
              style={{
                display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: "0 12px",
                border: 0, borderRadius: 10, background: "transparent", textAlign: "left",
                fontSize: 14, fontWeight: 600, color: "var(--ink-2)",
              }}
              onMouseEnter={(event) => { event.currentTarget.style.background = "var(--soft)"; }}
              onMouseLeave={(event) => { event.currentTarget.style.background = "transparent"; }}
            >
              {result.label}
              <span style={{ marginLeft: "auto", fontSize: 10, fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--muted)" }}>{result.hint}</span>
            </button>
          ))}
          {!results.length ? <p style={{ padding: 14, color: "var(--muted)", fontSize: 13 }}>Sin resultados.</p> : null}
        </div>
        <p style={{ fontSize: 11, color: "var(--muted)" }}>Atajo: ⌘K / Ctrl K</p>
      </div>
    </Dialog>
  );
}
