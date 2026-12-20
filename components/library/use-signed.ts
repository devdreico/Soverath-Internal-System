"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSupabaseReady } from "@/lib/queries";
import { signPaths } from "@/lib/storage";

export function useSignedUrls(paths: string[]) {
  const { ready } = useSupabaseReady();
  const unique = useMemo(() => Array.from(new Set(paths.filter(Boolean))).sort(), [paths]);
  const key = unique.join("|");
  const query = useQuery({
    queryKey: ["signed-urls", key],
    enabled: ready && unique.length > 0,
    staleTime: 50 * 60_000,
    gcTime: 60 * 60_000,
    refetchOnWindowFocus: true,
    queryFn: () => signPaths(unique, 3600),
  });
  return { urls: query.data ?? {}, query };
}
