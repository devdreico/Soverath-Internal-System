"use client";

import { useState } from "react";
import { Dialog, Field, Input, Select, useToast } from "@/components/ui";
import { useInvalidate, useSupabaseReady } from "@/lib/queries";
import type { Resource } from "@/lib/types";
import { fileKind } from "@/lib/storage";

const categories = [
  ["general", "General"],
  ["cover", "Portada"],
  ["icon", "Icono"],
  ["secondary_icon", "Icono secundario"],
  ["photo", "Foto real"],
  ["gallery_extra", "Galería extra"],
  ["special", "Especial"],
] as const;

export function ResourceMetaDialog({ resource, open, onOpenChange }: { resource: Resource | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !resource) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("resources").update({
      caption: String(form.get("caption") ?? "").trim(),
      alt_text: String(form.get("alt_text") ?? "").trim(),
      category: String(form.get("category") ?? "general"),
    }).eq("id", resource.id);
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([["resources"], ["recent-gallery"]]);
    toast("Detalles guardados.", "success");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Detalles del archivo" description={resource?.name} variant="sheet">
      {resource ? (
        <form key={resource.id} onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <Field label="Leyenda"><Input name="caption" maxLength={240} defaultValue={resource.caption} placeholder="Texto visible en la galería" /></Field>
          {fileKind(resource) === "image" ? <Field label="Texto alternativo" hint="Describe la imagen para accesibilidad."><Input name="alt_text" maxLength={240} defaultValue={resource.alt_text} /></Field> : null}
          <Field label="Categoría">
            <Select name="category" defaultValue={resource.category}>
              {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" onClick={() => onOpenChange(false)} style={{ minHeight: 44, padding: "0 16px", border: "1px solid var(--line)", borderRadius: 10, background: "var(--paper)", fontWeight: 700 }}>Cancelar</button>
            <button type="submit" disabled={busy} style={{ minHeight: 44, padding: "0 18px", border: 0, borderRadius: 10, background: "var(--ink)", color: "#fff", fontWeight: 700 }}>{busy ? "Guardando…" : "Guardar"}</button>
          </div>
        </form>
      ) : null}
    </Dialog>
  );
}
