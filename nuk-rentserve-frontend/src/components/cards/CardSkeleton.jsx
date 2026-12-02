export function CardSkeleton({ type = 'accommodation' }) {
  if (type === 'professional') {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 animate-pulse flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3.5 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-200 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-200 rounded w-1/2" />
            </div>
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-3.5 bg-slate-200 rounded w-full" />
            <div className="h-3 bg-slate-200 rounded w-2/3" />
          </div>
        </div>
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="h-5 bg-slate-200 rounded w-20" />
          <div className="h-9 bg-slate-200 rounded-xl w-24" />
        </div>
      </div>
    );
  }

  if (type === 'vehicle') {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 animate-pulse flex items-center gap-4">
        <div className="w-20 h-16 rounded-xl bg-slate-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-slate-200 rounded w-1/2" />
          <div className="h-3 bg-slate-200 rounded w-1/3" />
        </div>
        <div className="h-9 bg-slate-200 rounded-xl w-24" />
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden animate-pulse flex flex-col">
      <div className="w-full h-48 bg-slate-200" />
      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="h-3 bg-slate-200 rounded w-20" />
          <div className="h-5 bg-slate-200 rounded w-4/5" />
          <div className="h-3 bg-slate-200 rounded w-1/2" />
        </div>
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="h-5 bg-slate-200 rounded w-24" />
          <div className="h-8 bg-slate-200 rounded-lg w-20" />
        </div>
      </div>
    </div>
  );
}
