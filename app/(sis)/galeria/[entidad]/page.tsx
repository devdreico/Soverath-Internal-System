"use client";

import { useParams } from "next/navigation";
import { GalleryEntity } from "@/components/library/gallery-entity";

export default function GalleryEntityPage() {
  const params = useParams<{ entidad: string }>();
  return <GalleryEntity slug={params.entidad} />;
}
