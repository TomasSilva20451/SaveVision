import Link from "next/link";

export function TransactionsPagination({
  page,
  pageCount,
  hrefForPage,
  layout,
}: {
  page: number;
  pageCount: number;
  hrefForPage: (page: number) => string;
  layout: "mobile" | "desktop";
}) {
  if (pageCount <= 1) return null;

  const wrapperClass =
    layout === "mobile"
      ? "mt-6 flex flex-col gap-3"
      : "mt-4 flex items-center justify-between text-sm";

  return (
    <nav className={wrapperClass} aria-label="Paginação de movimentos">
      <p className="text-sm text-slate-500">
        Página {page} de {pageCount}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            href={hrefForPage(page - 1)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-blue-700 transition hover:bg-blue-50 dark:hover:bg-blue-950/30"
          >
            Anterior
          </Link>
        ) : (
          <span className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-4 text-sm text-slate-400">
            Anterior
          </span>
        )}
        {page < pageCount ? (
          <Link
            href={hrefForPage(page + 1)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-blue-700 transition hover:bg-blue-50 dark:hover:bg-blue-950/30"
          >
            Seguinte
          </Link>
        ) : (
          <span className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-4 text-sm text-slate-400">
            Seguinte
          </span>
        )}
      </div>
    </nav>
  );
}