"use client";

import { useSyncExternalStore } from "react";

export function useMinWidthMd() {
  return useSyncExternalStore(
    (onChange) => {
      const mediaQuery = window.matchMedia("(min-width: 768px)");
      mediaQuery.addEventListener("change", onChange);
      return () => mediaQuery.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false,
  );
}
