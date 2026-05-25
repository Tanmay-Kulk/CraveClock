"use client";

import { useEffect } from "react";

import { useGastronomyStore } from "@/hooks/use-gastronomy-store";

export function GastronomyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const loadCache = useGastronomyStore((state) => state.loadCache);

  useEffect(() => {
    loadCache();
  }, [loadCache]);

  return children;
}
