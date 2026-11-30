"use client";

import { useEffect } from "react";

export function ScrollToTransactionsTop({ page }: { page: number }) {
  useEffect(() => {
    const target = document.getElementById("transactions-list-top");
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [page]);

  return null;
}