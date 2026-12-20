"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, Check, LogOut, ShieldCheck, Smartphone } from "lucide-react";
import { useAuth } from "@/lib/auth/provider";
import { useSupabaseReady } from "@/lib/queries";
import { PageHeader, Badge, useToast } from "@/components/ui";
import s from "@/components/ui/surfaces.module.css";
import styles from "./configuracion.module.css";

const tables = [
  "entities",
  "entity_relationships",
  "entity_documents",
  "missions",
  "projects",
  "tasks",
  "metrics",
  "metric_values",
  "internal_accounts",
  "operation_events",
  "resources",
  "resource_folders",
  "ai_concepts",
  "roadmap_nodes",
  "people",
  "roadmap_projects",
  "roadmap_project_steps",
  "audit_events",
];

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function ConfiguracionPage() {
  const { user, signOut } = useAuth();
  const { client } = useSupabaseReady();
  const router = useRouter();
  const toast = useToast();
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setDensity(window.localStorage.getItem("sis:density") === "compact" ? "compact" : "comfortable");
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function changeDensity(next: "comfortable" | "compact") {
    setDensity(next);
    window.localStorage.setItem("sis:density", next);
    window.dispatchEvent(new Event("sis:density"));
  }

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") toast("SIS instalado.", "success");
    setInstallPrompt(null);
  }

  async function exportBackup() {
    if (!client) return;
    setExporting(true);
    try {
      const backup: Record<string, unknown[]> = {};
      for (const table of tables) {
        const rows: unknown[] = [];
        for (let from = 0; ; from += 1000) {
          const { data, error } = await client.from(table).select("*").range(from, from + 999);
          if (error) throw error;
          rows.push(...(data ?? []));
          if (!data || data.length < 1000) break;
        }
        backup[table] = rows;
      }
      const payload = { exported_at: new Date().toISOString(), tables: backup };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `sis-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast("Respaldo descargado.", "success");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "No se pudo exportar.", "error");
    } finally {
      setExporting(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  return (
    <div className="page pageNarrow">
      <PageHeader eyebrow="Sistema" title="Configuración" description="Presentación, cuenta y respaldo de datos." />

      <div className={s.stack}>
        <section className={s.panel}>
          <h2 className={s.sectionTitle}>Presentación</h2>
          <p className={s.sectionSub}>La densidad cambia el espaciado de la navegación y las listas.</p>
          <div className={s.chipRow} style={{ marginTop: 12 }}>
            <button type="button" className={`${s.chip} ${density === "comfortable" ? s.chipActive : ""}`} onClick={() => changeDensity("comfortable")}>Cómoda</button>
            <button type="button" className={`${s.chip} ${density === "compact" ? s.chipActive : ""}`} onClick={() => changeDensity("compact")}>Compacta</button>
          </div>
        </section>

        <section className={s.panel}>
          <h2 className={s.sectionTitle}>Cuenta</h2>
          <dl className={styles.list}>
            <div><dt>Correo</dt><dd>{user?.email ?? "—"}</dd></div>
            <div><dt>Nivel de seguridad</dt><dd><Badge tone="success"><ShieldCheck size={13} /> AAL2 · TOTP</Badge></dd></div>
            <div><dt>Rol</dt><dd>Founder</dd></div>
          </dl>
          <button type="button" className={styles.dangerButton} onClick={() => void handleSignOut()}><LogOut size={16} /> Cerrar sesión</button>
        </section>

        <section className={s.panel}>
          <h2 className={s.sectionTitle}>Instalar como app</h2>
          <p className={s.sectionSub}>SIS funciona como PWA en móvil y escritorio. Sin datos en caché: siempre en línea.</p>
          <div className={s.row}>
            <button type="button" className={styles.primaryButton} onClick={() => void install()} disabled={!installPrompt}><Smartphone size={16} /> Instalar SIS</button>
            <span className={s.tiny}>{installPrompt ? "Disponible en este navegador." : "En iOS: Compartir → Añadir a pantalla de inicio."}</span>
          </div>
        </section>

        <section className={s.panel}>
          <h2 className={s.sectionTitle}>Respaldo</h2>
          <p className={s.sectionSub}>Descarga un JSON con todas las tablas del sistema. Úsalo como copia manual.</p>
          <button type="button" className={styles.secondaryButton} onClick={() => void exportBackup()} disabled={exporting}>
            {exporting ? "Exportando…" : <><ArrowDownToLine size={16} /> Exportar respaldo</>}
          </button>
          <p className={s.tiny} style={{ marginTop: 10 }}>Incluye datos privados. Guárdalo en un lugar seguro.</p>
        </section>

        <section className={s.panel}>
          <h2 className={s.sectionTitle}>Seguridad</h2>
          <ul className={styles.security}>
            <li><Check size={14} /> Acceso Founder con contraseña y TOTP (AAL2).</li>
            <li><Check size={14} /> RLS activo en todas las tablas y Storage privado.</li>
            <li><Check size={14} /> La IA nunca ejecuta cambios sin confirmación.</li>
            <li><Check size={14} /> Al cerrar sesión se limpian caché, borradores y conversación.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
