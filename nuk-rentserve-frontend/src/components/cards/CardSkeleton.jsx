export function CardSkeleton({ type = 'accommodation' }) {
  if (type === 'professional') {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3.5 mb-3.5">
            <div className="w-14 h-14 rounded-lg skeleton-shimmer shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 skeleton-shimmer rounded w-1/3" />
              <div className="h-4 skeleton-shimmer rounded w-3/4" />
            </div>
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-3 skeleton-shimmer rounded w-1/2" />
            <div className="h-3 skeleton-shimmer rounded w-full" />
          </div>
        </div>
        <div className="pt-3.5 border-t border-[#E5E7EB] flex items-center justify-between">
          <div className="h-5 skeleton-shimmer rounded w-20" />
          <div className="h-8 skeleton-shimmer rounded-lg w-24" />
        </div>
      </div>
    );
  }

  if (type === 'vehicle') {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-card flex items-center gap-4">
        <div className="w-20 h-16 rounded-lg skeleton-shimmer shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 skeleton-shimmer rounded w-1/2" />
          <div className="h-3 skeleton-shimmer rounded w-1/3" />
        </div>
        <div className="h-8 skeleton-shimmer rounded-lg w-24" />
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-card flex flex-col">
      <div className="w-full h-52 skeleton-shimmer" />
      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="h-5 skeleton-shimmer rounded w-24" />
          <div className="h-4 skeleton-shimmer rounded w-4/5" />
          <div className="h-3 skeleton-shimmer rounded w-1/2" />
        </div>
        <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
          <div className="h-4 skeleton-shimmer rounded w-24" />
          <div className="h-4 skeleton-shimmer rounded w-20" />
        </div>
      </div>
    </div>
  );
}
