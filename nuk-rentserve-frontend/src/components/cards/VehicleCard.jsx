import { Users, Check, ArrowRight, ShieldCheck } from 'lucide-react';

export function VehicleCard({ vehicle, selected = false, onSelect }) {
  const { tag, title, kannada, capacity, rateLabel, desc, img } = vehicle;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group w-full text-left rounded-xl p-4 transition-colors border relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
        selected
          ? 'bg-[#FDF2F4] border-[#C8102E] shadow-xs'
          : 'bg-white border-[#E5E7EB] hover:border-slate-300'
      }`}
    >
      {selected && (
        <span className="absolute -top-2 right-4 bg-[#C8102E] text-white rounded-md p-1">
          <Check size={12} strokeWidth={3} />
        </span>
      )}

      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="w-24 h-20 rounded-lg overflow-hidden bg-[#F8FAFC] shrink-0 border border-[#E5E7EB]">
          <img src={img} alt={title} loading="lazy" className="w-full h-full object-cover" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] px-2 py-0.5 rounded">
              {tag}
            </span>
            {kannada && (
              <span className="text-[11px] font-medium text-[#C8102E]">{kannada}</span>
            )}
          </div>

          <h3 className="font-semibold text-[#111827] text-base truncate group-hover:text-[#C8102E] transition-colors">
            {title}
          </h3>
          <p className="text-xs text-[#64748B] line-clamp-2 mt-0.5 leading-relaxed">{desc}</p>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B] mt-2">
            <span className="inline-flex items-center gap-1 font-medium">
              <Users size={12} className="text-[#64748B]" />
              {capacity}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <ShieldCheck size={12} />
              {rateLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="shrink-0 self-end sm:self-center">
        <span
          className={`inline-flex items-center gap-1 text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors ${
            selected
              ? 'bg-[#C8102E] text-white'
              : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] group-hover:bg-[#C8102E] group-hover:text-white group-hover:border-[#C8102E]'
          }`}
        >
          {selected ? 'Selected' : 'Choose'}
          <ArrowRight size={13} />
        </span>
      </div>
    </button>
  );
}
