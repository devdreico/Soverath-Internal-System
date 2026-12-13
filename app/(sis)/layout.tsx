"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/provider";
import { AppShell } from "@/components/shell/app-shell";

function BootScreen({ text }: { text: string }) {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
        <span style={{ width: 44, height: 44, display: "grid", placeItems: "center", borderRadius: 12, background: "var(--ink)", color: "#fff" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 17 12 5l7 12" /><path d="M8 17h8" /></svg>
        </span>
        <p style={{ fontSize: 12, letterSpacing: ".16em", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>{text}</p>
      </div>
    </main>
  );
}

export default function SisLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [router, status]);

  if (status === "checking") return <BootScreen text="Verificando sesión" />;
  if (status === "mfa" || status === "anonymous") return <BootScreen text="Redirigiendo al acceso" />;
  return <AppShell>{children}</AppShell>;
}
