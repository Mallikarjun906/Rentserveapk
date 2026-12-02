import { Users, Check, ArrowRight, ShieldCheck } from 'lucide-react';

export function VehicleCard({ vehicle, selected = false, onSelect }) {
  const { tag, title, kannada, capacity, rateLabel, desc, img } = vehicle;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group w-full text-left rounded-2xl p-4 transition-all duration-200 border-2 relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
        selected
          ? 'bg-[#fff0f2]/60 border-[#c51d37] shadow-md'
          : 'bg-white border-slate-200/90 hover:border-[#c51d37]/50 hover:shadow-sm'
      }`}
    >
      {selected && (
        <span className="absolute -top-2.5 right-4 bg-[#c51d37] text-white rounded-full p-1 shadow-xs">
          <Check size={12} strokeWidth={3} />
        </span>
      )}

      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="w-24 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
          <img src={img} alt={title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
              {tag}
            </span>
            {kannada && (
              <span className="text-[11px] font-semibold text-[#c51d37]">{kannada}</span>
            )}
          </div>

          <h3 className="font-bold text-slate-900 text-base truncate group-hover:text-[#c51d37] transition-colors">
            {title}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">{desc}</p>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-2">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Users size={12} className="text-slate-400" />
              {capacity}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <ShieldCheck size={12} />
              {rateLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="shrink-0 self-end sm:self-center">
        <span
          className={`inline-flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors ${
            selected
              ? 'bg-[#c51d37] text-white'
              : 'bg-slate-100 text-slate-800 group-hover:bg-[#c51d37] group-hover:text-white'
          }`}
        >
          {selected ? 'Selected' : 'Choose'}
          <ArrowRight size={13} />
        </span>
      </div>
    </button>
  );
}
