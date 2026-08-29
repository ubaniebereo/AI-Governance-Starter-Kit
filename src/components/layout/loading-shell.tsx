/** Skeleton shown during the server render and until localStorage data is loaded. */
export function LoadingShell() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden="true">
      <div className="space-y-2 border-b border-slate-200 pb-5">
        <div className="h-7 w-64 rounded bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 rounded-lg border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 rounded-lg border border-slate-200 bg-white lg:col-span-2" />
        <div className="h-72 rounded-lg border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
