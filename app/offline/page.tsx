export const metadata = { title: "Sin conexión" };

export default function OfflinePage() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 420, display: "grid", gap: 12, textAlign: "center", justifyItems: "center" }}>
        <span style={{ width: 46, height: 46, display: "grid", placeItems: "center", borderRadius: 13, background: "var(--ink)", color: "#fff", fontSize: 20, fontWeight: 800 }}>S</span>
        <h1 style={{ fontSize: 26, letterSpacing: "-.04em" }}>Sin conexión</h1>
        <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>SIS necesita conexión para mostrar tus datos. Vuelve a intentarlo cuando recuperes la red.</p>
        <a href="/hoy" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 18px", borderRadius: 10, background: "var(--ink)", color: "#fff", fontWeight: 700, fontSize: 13 }}>Reintentar</a>
      </div>
    </main>
  );
}
