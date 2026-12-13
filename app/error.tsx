"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page pageNarrow" style={{ minHeight: "70dvh", display: "grid", placeItems: "center" }}>
      <div className="card panel" style={{ display: "grid", gap: 14, maxWidth: 460 }}>
        <span className="muted" style={{ fontSize: 12, letterSpacing: ".14em", fontWeight: 700 }}>SIS · ERROR</span>
        <h1 style={{ fontSize: 26, letterSpacing: "-.04em" }}>Algo no cargó.</h1>
        <p className="muted" style={{ fontSize: 14 }}>La vista se interrumpió. Tus datos siguen en Supabase; reintenta la carga o vuelve al inicio.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button onClick={reset}><RefreshCw size={16} /> Reintentar</Button>
          <a className="button" href="/hoy" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 16px", border: "1px solid var(--line)", borderRadius: 10 }}>Ir a Hoy</a>
        </div>
      </div>
    </main>
  );
}
