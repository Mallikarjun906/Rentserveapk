import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Wrench,
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Sparkles,
  Wind,
  Settings,
  ArrowRight,
  Phone
} from 'lucide-react';
import { rupee } from '../ui';

function getCategoryIcon(categoryText = '') {
  const cat = String(categoryText).toLowerCase();
  if (cat.includes('electr')) return Zap;
  if (cat.includes('plumb')) return Droplets;
  if (cat.includes('carpent') || cat.includes('wood')) return Hammer;
  if (cat.includes('paint')) return Paintbrush;
  if (cat.includes('clean') || cat.includes('maid') || cat.includes('pest')) return Sparkles;
  if (cat.includes('ac') || cat.includes('cool') || cat.includes('hvac')) return Wind;
  if (cat.includes('appli') || cat.includes('repair')) return Settings;
  return Wrench;
}

export function ProfessionalCard({ item, kind = 'service', onBook }) {
  const [photoError, setPhotoError] = useState(false);
  const id = item._id || item.id;
  const isProvider = kind === 'provider';

  const title = isProvider
    ? item.name || item.fullName || 'Service Provider'
    : item.title || item.name || 'Local Service';

  const providerName = isProvider
    ? (item.businessName && item.businessName !== item.category && item.businessName !== item.trade ? item.businessName : '')
    : item.providerId?.name || item.providerName || '';

  const category = isProvider
    ? item.category || item.trade || 'Home Service'
    : item.category?.name || item.categoryId?.name || item.category || 'Local Service';

  const location = item.location || item.area || item.city || 'North Karnataka';
  const desc = item.description || item.bio || '';
  const photo =
    item.photo ||
    item.profilePhoto ||
    item.providerId?.profileImage?.url ||
    item.images?.[0]?.url ||
    item.images?.[0] ||
    item.image ||
    '';
  const phone = item.phone || item.providerId?.phone || '';

  // Pricing display strictly from backend data
  let priceDisplay = 'Contact for quote';
  if (item.priceRange?.min != null && (item.priceRange.min > 0 || item.priceRange.max > 0)) {
    priceDisplay =
      item.priceRange.max && item.priceRange.max !== item.priceRange.min
        ? `${rupee(item.priceRange.min)} – ${rupee(item.priceRange.max)}`
        : `From ${rupee(item.priceRange.min)}`;
  } else if (item.price) {
    priceDisplay = String(item.price);
  } else if (item.rate) {
    priceDisplay = String(item.rate);
  }

  // Verification status strictly derived from backend fields
  const isVerified = Boolean(
    item.verified === true ||
      item.isVerified === true ||
      item.verificationStatus === 'verified' ||
      item.approvalStatus === 'approved' ||
      item.status === 'approved' ||
      item.providerId?.verificationStatus === 'verified' ||
      item.providerId?.approvalStatus === 'approved'
  );

  const detailPath = isProvider ? `/providers/${id}` : `/services/${id}`;
  const CategoryIcon = getCategoryIcon(category);

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between h-full">
      <div>
        {/* Header: Profile photo / category icon + Title + Provider + Verification */}
        <div className="flex items-start gap-3.5 mb-3.5">
          <Link
            to={detailPath}
            state={isProvider ? { provider: item } : undefined}
            aria-label={`View ${title || category || 'service'} details`}
            className="w-14 h-14 rounded-lg overflow-hidden bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center shrink-0"
          >
            {photo && !photoError ? (
              <img
                src={photo}
                alt={title || category || 'Service provider'}
                loading="lazy"
                width={56}
                height={56}
                onError={() => setPhotoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <CategoryIcon size={22} className="text-[#C8102E]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E] truncate">
                {category}
              </span>
              {isVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0">
                  <ShieldCheck size={12} />
                  Verified
                </span>
              )}
            </div>

            <Link
              to={detailPath}
              state={isProvider ? { provider: item } : undefined}
              className="block"
            >
              <h3 className="font-semibold text-[#111827] text-base leading-snug line-clamp-1 group-hover:text-[#C8102E] transition-colors">
                {title}
              </h3>
            </Link>

            {providerName && (
              <p className="text-xs text-[#4B5563] truncate mt-0.5">
                by {providerName}
              </p>
            )}
          </div>
        </div>

        {/* Location & Experience (only if provided) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B5563] mb-2.5">
          <span className="inline-flex items-center gap-1 min-w-0">
            <MapPin size={13} className="text-[#4B5563] shrink-0" />
            <span className="truncate">{location}</span>
          </span>
          {item.experience && (
            <span className="text-xs text-[#4B5563] border-l border-[#E5E7EB] pl-3">
              {item.experience}
            </span>
          )}
        </div>

        {/* Description */}
        {desc && (
          <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed line-clamp-2 mb-4">
            {desc}
          </p>
        )}
      </div>

      {/* Footer: Pricing + Contact / Action */}
      <div className="pt-3.5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4B5563] block">
            {isProvider ? 'Visiting Charge' : 'Starting Rate'}
          </span>
          <span className="text-sm font-bold text-[#111827] whitespace-nowrap block">
            {priceDisplay}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {phone && (
            <a
              href={`tel:${phone}`}
              aria-label={`Call ${title}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#F8FAFC] hover:border-slate-300 transition-colors"
              title={`Call ${phone}`}
            >
              <Phone size={14} />
            </a>
          )}

          {onBook ? (
            <button
              type="button"
              onClick={() => onBook(item)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs font-semibold transition-colors"
            >
              <span>Book</span>
            </button>
          ) : null}

          <Link
            to={detailPath}
            state={isProvider ? { provider: item } : undefined}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              onBook
                ? 'border border-[#E5E7EB] text-[#111827] hover:bg-[#F8FAFC]'
                : 'bg-[#C8102E] hover:bg-[#9E0B22] text-white'
            }`}
          >
            <span>View Profile</span>
            {!onBook && <ArrowRight size={13} />}
          </Link>
        </div>
      </div>
    </article>
  );
}
