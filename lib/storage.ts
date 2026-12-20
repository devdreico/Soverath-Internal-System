"use client";

import { getSupabase } from "@/lib/supabase";
import type { Resource } from "@/lib/types";

export const BUCKET = "sis-private";
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const PREVIEW_SUFFIX = ".preview.webp";
export const UPLOAD_ACCEPT = "image/*,video/*,audio/*,.heic,.heif,.mov,.mkv,.avi,.m4v,.m4a,.pdf,.md,.markdown,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.7z,.psd,.ai";

export type FileKind = "image" | "video" | "audio" | "pdf" | "text" | "other";

export function fileKind(resource: Pick<Resource, "mime_type" | "name">): FileKind {
  const mime = (resource.mime_type ?? "").toLowerCase();
  const name = (resource.name ?? "").toLowerCase();
  if (mime === "image/svg+xml" || /\.svgz?$/i.test(name) || /hei[cf]/.test(mime) || /\.hei[cf]$/i.test(name)) return "other";
  if (mime.startsWith("image/") || /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(name)) return "image";
  if (mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(name)) return "video";
  if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(name)) return "audio";
  if (mime === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  if (/\.(md|markdown|txt)$/i.test(name) || mime.startsWith("text/")) return "text";
  return "other";
}

export function previewPathFor(storagePath: string) {
  return `${storagePath}${PREVIEW_SUFFIX}`;
}

export function sanitizeFileName(name: string) {
  return name.replace(/[^\p{L}\p{N}._-]+/gu, "-").slice(-180) || "archivo";
}

export function storagePathFor(entityId: string, area: string, fileName: string) {
  return `${entityId}/${area}/${crypto.randomUUID()}-${sanitizeFileName(fileName)}`;
}

export async function createSignedUpload(path: string) {
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) throw error;
  return data;
}

export type UploadResult = { previewPath?: string; width?: number; height?: number };

export async function uploadWithProgress(
  file: File,
  path: string,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const signed = await createSignedUpload(path);
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", signed.signedUrl);
    request.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    request.setRequestHeader("cache-control", "3600");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error(`La carga falló (${request.status}). ${request.responseText?.slice(0, 160) ?? ""}`.trim()));
    };
    request.onerror = () => reject(new Error("No se pudo subir el archivo. Revisa la conexión."));
    request.onabort = () => reject(new Error("Carga cancelada."));
    signal?.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file);
  });
}

export async function makePreview(file: File): Promise<{ blob: Blob; width: number; height: number } | null> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || /hei[cf]/i.test(file.type)) return null;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  bitmap.close();
  return blob ? { blob, width, height } : null;
}

export async function uploadPreview(file: File, path: string): Promise<{ path: string; width: number; height: number } | null> {
  const preview = await makePreview(file);
  if (!preview) return null;
  const signed = await createSignedUpload(path);
  const response = await fetch(signed.signedUrl, {
    method: "PUT",
    headers: { "Content-Type": "image/webp", "cache-control": "31536000" },
    body: preview.blob,
  });
  if (!response.ok) return null;
  return { path, width: preview.width, height: preview.height };
}

export async function removeObjects(paths: string[]) {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  for (let index = 0; index < unique.length; index += 100) {
    const { error } = await getSupabase().storage.from(BUCKET).remove(unique.slice(index, index + 100));
    if (error) throw error;
  }
}

export async function signPaths(paths: string[], expiresIn = 3600) {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  const result: Record<string, string> = {};
  for (let index = 0; index < unique.length; index += 100) {
    const chunk = unique.slice(index, index + 100);
    const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrls(chunk, expiresIn);
    if (error) throw error;
    for (const item of data ?? []) {
      if (item.signedUrl && item.path) result[item.path] = item.signedUrl;
    }
  }
  return result;
}

export async function signedUrlFor(path: string, expiresIn = 3600, download?: string) {
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrl(path, expiresIn, download ? { download } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

export async function downloadResource(resource: Pick<Resource, "storage_path" | "name">) {
  const url = await signedUrlFor(resource.storage_path, 60, resource.name);
  const link = document.createElement("a");
  link.href = url;
  link.download = resource.name;
  link.rel = "noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function formatBytes(bytes?: number | null) {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}
