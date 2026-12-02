import { Link } from 'react-router-dom';
import { ShieldCheck, MapPin, Wrench, ArrowRight, Sparkles } from 'lucide-react';
import { rupee } from '../ui';

export function ProfessionalCard({
  item,
  kind = 'service',
  onBook,
}) {
  const id = item._id || item.id;
  const title = item.title || item.name || item.displayName || 'Local Service';
  const providerName = item.providerId?.name || item.provider?.name || item.fullName || item.name || '';
  const category = item.category?.name || item.categoryId?.name || item.category || item.trade || 'Home Service';
  const location = item.location || item.area || item.city || item.address || 'North Karnataka';
  const experience = item.experience || (item.experienceYears ? `${item.experienceYears}+ yrs exp` : 'Verified Local Pro');
  const photo =
    item.images?.[0]?.url ||
    item.images?.[0] ||
    item.photo ||
    item.profilePhoto ||
    item.image ||
    item.providerId?.profileImage?.url ||
    '';

  let priceLabel = 'Contact for quote';
  if (item.priceRange?.min != null && (item.priceRange.min > 0 || item.priceRange.max > 0)) {
    priceLabel =
      item.priceRange.max && item.priceRange.max !== item.priceRange.min
        ? `${rupee(item.priceRange.min)}–${rupee(item.priceRange.max)}`
        : `From ${rupee(item.priceRange.min)}`;
  } else if (item.price || item.rate) {
    priceLabel = String(item.price || item.rate);
  }

  const detailPath = kind === 'provider' ? `/providers/${id}` : `/services/${id}`;

  return (
    <article className="group bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-[#c51d37]/50 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-start gap-3.5 mb-3.5">
          <div className="relative shrink-0">
            {photo ? (
              <img
                src={photo}
                alt={title}
                loading="lazy"
                className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#fff0f2] to-rose-100 border border-rose-200/60 flex items-center justify-center text-lg font-extrabold text-[#c51d37]">
                {(providerName || title).charAt(0).toUpperCase()}
              </div>
            )}
            <span
              title="Verified UK RentServe Listing"
              className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-xs border-2 border-white"
            >
              <ShieldCheck size={11} strokeWidth={3} />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-1 group-hover:text-[#c51d37] transition-colors">
              {title}
            </h3>
            {providerName && providerName !== title && (
              <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                By {providerName}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#c51d37] bg-[#fff0f2] px-2 py-0.5 rounded-md">
                <Wrench size={10} />
                {category}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                <Sparkles size={10} />
                {experience}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
          <MapPin size={13} className="text-[#c51d37] shrink-0" />
          <span className="truncate">{location}</span>
        </div>

        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
          {item.description || item.bio || 'Verified local service professional available for doorstep enquiries and bookings.'}
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
            Rate / Visit
          </span>
          <div className="text-sm font-extrabold text-slate-900">{priceLabel}</div>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to={detailPath}
            state={kind === 'provider' ? { provider: item } : undefined}
            className="text-xs font-bold px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Details
          </Link>
          {onBook ? (
            <button
              type="button"
              onClick={() => onBook(item)}
              className="inline-flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white shadow-xs transition-all active:scale-95"
            >
              Book
              <ArrowRight size={13} />
            </button>
          ) : (
            <Link
              to={detailPath}
              state={kind === 'provider' ? { provider: item } : undefined}
              className="inline-flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white shadow-xs transition-all"
            >
              View
              <ArrowRight size={13} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
