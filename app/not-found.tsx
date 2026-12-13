import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 420, display: "grid", gap: 10, justifyItems: "start" }}>
        <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--muted)" }}>SIS · 404</span>
        <h1 style={{ fontSize: 30, letterSpacing: "-.045em" }}>Esta página no existe.</h1>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>El enlace puede haber cambiado. Vuelve al centro de mando.</p>
        <Link href="/hoy" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 18px", borderRadius: 10, background: "var(--ink)", color: "#fff", fontWeight: 700, fontSize: 13 }}>Ir a Hoy</Link>
      </div>
    </main>
  );
}
