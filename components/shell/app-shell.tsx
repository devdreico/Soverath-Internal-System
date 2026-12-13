"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { LogOut, Menu, Plus, Search, X } from "lucide-react";
import { useAuth } from "@/lib/auth/provider";
import { activeHref, mobileTabs, primaryNav, systemNav } from "@/lib/nav";
import { IconButton } from "@/components/ui";
import { CommandPalette } from "@/components/shell/command-palette";
import { QuickCapture } from "@/components/shell/quick-capture";
import styles from "./app-shell.module.css";

function useDensity() {
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  useEffect(() => {
    const read = () => setDensity(window.localStorage.getItem("sis:density") === "compact" ? "compact" : "comfortable");
    read();
    window.addEventListener("sis:density", read);
    return () => window.removeEventListener("sis:density", read);
  }, []);
  return density;
}

function Brand() {
  return (
    <Link href="/hoy" className={styles.brand} aria-label="SIS · Hoy">
      <span className={styles.brandMark} aria-hidden>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 17 12 5l7 12" /><path d="M8 17h8" /></svg>
      </span>
      <span className={styles.brandText}>
        <b>SOVERATH</b>
        <small>INTERNAL SYSTEM</small>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeHref(pathname);
  const render = (items: typeof primaryNav) => items.map((item) => {
    const isActive = item.href === active;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={`${styles.navItem} ${isActive ? styles.navItemActive : ""}`}
        aria-current={isActive ? "page" : undefined}
      >
        <item.icon size={18} />
        <span className={styles.navItemText}>{item.label}</span>
      </Link>
    );
  });
  return (
    <>
      <nav className={styles.navGroup} aria-label="Operación">{render(primaryNav)}</nav>
      <nav className={styles.navGroup} aria-label="Sistema">
        <span className={styles.navLabel}>Sistema</span>
        {render(systemNav)}
      </nav>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const density = useDensity();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [capture, setCapture] = useState(false);

  useEffect(() => { setDrawer(false); }, [pathname]);

  const onKeyDown = useCallback((event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setPalette((current) => !current);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  return (
    <div className={styles.shell} data-density={density}>
      <aside className={styles.sidebar}>
        <Brand />
        <NavLinks />
        <div className={styles.sidebarFoot}>
          <button type="button" onClick={() => setCapture(true)} style={{ minHeight: 42, border: 0, borderRadius: 10, background: "var(--soft)", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Plus size={16} /> Nueva captura
          </button>
          <button type="button" onClick={() => setPalette(true)} style={{ minHeight: 38, border: "1px solid var(--line)", borderRadius: 10, background: "var(--paper)", fontWeight: 700, fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Search size={14} /> Buscar <span className="kbd" style={{ marginLeft: 4 }}>⌘K</span>
          </button>
          <div className={styles.userCard}>
            <b>{user?.email?.split("@")[0] ?? "Founder"}</b>
            <small>{user?.email ?? ""}</small>
          </div>
          <div className={styles.sidebarActions}>
            <IconButton label="Cerrar sesión" onClick={() => void handleSignOut()}><LogOut size={17} /></IconButton>
          </div>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.mobileHeader}>
          <Link href="/hoy" className={styles.mobileBrand} aria-label="SIS · Hoy">
            <span className={styles.mobileBrandMark} aria-hidden>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M5 17 12 5l7 12" /><path d="M8 17h8" /></svg>
            </span>
            <b>SIS</b>
          </Link>
          <div style={{ display: "flex", gap: 2 }}>
            <IconButton label="Buscar" onClick={() => setPalette(true)}><Search size={19} /></IconButton>
            <IconButton label="Abrir menú" onClick={() => setDrawer(true)}><Menu size={20} /></IconButton>
          </div>
        </header>
        <main id="main-content" className={styles.content}>{children}</main>
      </div>

      <nav className={styles.tabbar} aria-label="Navegación principal">
        {mobileTabs.map((tab) => {
          const isActive = tab.href === activeHref(pathname);
          return (
            <Link key={tab.href} href={tab.href} className={`${styles.tab} ${isActive ? styles.tabActive : ""}`} aria-current={isActive ? "page" : undefined}>
              <tab.icon />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      <button type="button" className={styles.fab} onClick={() => setCapture(true)} aria-label="Captura rápida">
        <Plus size={24} />
      </button>

      <DialogPrimitive.Root open={drawer} onOpenChange={setDrawer}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="overlay" style={{ position: "fixed", inset: 0, zIndex: 79, background: "rgba(12,12,11,.45)", backdropFilter: "blur(2px)" }} />
          <DialogPrimitive.Content className={styles.drawer}>
            <div className={styles.drawerHead}>
              <Brand />
              <DialogPrimitive.Close asChild><IconButton label="Cerrar menú"><X size={19} /></IconButton></DialogPrimitive.Close>
            </div>
            <DialogPrimitive.Title style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Menú</DialogPrimitive.Title>
            <NavLinks onNavigate={() => setDrawer(false)} />
            <div className={styles.sidebarFoot}>
              <div className={styles.userCard}>
                <b>{user?.email?.split("@")[0] ?? "Founder"}</b>
                <small>{user?.email ?? ""}</small>
              </div>
              <button type="button" onClick={() => void handleSignOut()} style={{ minHeight: 44, border: "1px solid var(--line)", borderRadius: 10, background: "var(--paper)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontWeight: 700, fontSize: 13, color: "var(--muted)" }}>
                <LogOut size={16} /> Cerrar sesión
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <CommandPalette open={palette} onOpenChange={setPalette} />
      <QuickCapture open={capture} onOpenChange={setCapture} />
    </div>
  );
}
