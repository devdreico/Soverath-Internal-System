import type { LucideIcon } from "lucide-react";
import { BarChart3, BookOpen, GitFork, Images, LayoutDashboard, Layers3, Network, Settings, Sparkles, Target, Users, Wallet } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; short?: string };

export const primaryNav: NavItem[] = [
  { href: "/hoy", label: "Hoy", icon: LayoutDashboard },
  { href: "/red", label: "Red", icon: Network, short: "Red" },
  { href: "/jerarquia", label: "Jerarquía", icon: GitFork, short: "Jerarquía" },
  { href: "/galeria", label: "Galería", icon: Images, short: "Galería" },
  { href: "/documentos", label: "Documentos", icon: BookOpen },
  { href: "/objetivos", label: "Objetivos", icon: Target, short: "Objetivos" },
  { href: "/personas", label: "Personas", icon: Users, short: "Personas" },
  { href: "/metricas", label: "Métricas", icon: BarChart3 },
  { href: "/movimientos", label: "Movimientos", icon: Wallet },
];

export const systemNav: NavItem[] = [
  { href: "/roadmap", label: "Roadmap", icon: Layers3 },
  { href: "/asistente", label: "Asistente AI", icon: Sparkles, short: "AI" },
  { href: "/configuracion", label: "Configuración", icon: Settings },
];

export const allNav: NavItem[] = [...primaryNav, ...systemNav];

export const mobileTabs: NavItem[] = [
  { href: "/hoy", label: "Hoy", icon: LayoutDashboard },
  { href: "/red", label: "Red", icon: Network },
  { href: "/galeria", label: "Galería", icon: Images },
  { href: "/objetivos", label: "Objetivos", icon: Target },
  { href: "/asistente", label: "AI", icon: Sparkles },
];

export function activeHref(pathname: string) {
  return allNav
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0] ?? "";
}
