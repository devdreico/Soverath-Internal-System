import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Soverath Internal System",
    short_name: "SIS",
    description: "Centro de mando privado de Andrei / Founder.",
    id: "/",
    start_url: "/hoy",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f0f0e",
    lang: "es-CO",
    dir: "ltr",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Galería", short_name: "Galería", url: "/galeria" },
      { name: "Objetivos", short_name: "Objetivos", url: "/objetivos" },
      { name: "Asistente", short_name: "Asistente", url: "/asistente" },
    ],
  };
}
