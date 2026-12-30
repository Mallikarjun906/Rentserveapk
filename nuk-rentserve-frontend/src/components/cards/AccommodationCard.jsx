import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Building2, Home, BedDouble, Store, Heart, ShieldCheck, ArrowRight, Phone } from 'lucide-react';
import { useFavourites } from '../../context/FavouritesContext';
import { rupee } from '../ui';

const TYPE_LABELS = {
  house: 'Independent House',
  apartment: 'Apartment',
  room: 'Single Room',
  pg: 'PG / Hostel',
  shop: 'Shop',
  commercial: 'Commercial Space'
};

function getPropertyFallbackIcon(type = '') {
  const t = String(type).toLowerCase();
  if (t.includes('house') || t.includes('villa')) return Home;
  if (t.includes('room') || t.includes('pg') || t.includes('hostel')) return BedDouble;
  if (t.includes('shop') || t.includes('commercial')) return Store;
  return Building2;
}

export function AccommodationCard({ property }) {
  const { isSaved, toggleFavourite } = useFavourites();
  const [imgError, setImgError] = useState(false);
  const id = property._id || property.id;
  const saved = isSaved(id);

  const rawImage =
    property.images?.[0]?.url || property.images?.[0] || property.image || property.cover || '';
  const typeKey = String(property.type || 'house').toLowerCase();
  const typeLabel = TYPE_LABELS[typeKey] || property.type || 'Rental';
  const location = property.location || property.city || 'North Karnataka';
  const rent = property.rent ?? 0;
  const period = property.rentPeriod || 'mo';
  const facilities = Array.isArray(property.facilities) ? property.facilities.slice(0, 3) : [];
  const ownerName = property.ownerId?.name || property.ownerName || '';
  const ownerPhone = property.ownerId?.phone || property.contactPhone || '';
  const isVerified = Boolean(
    property.verified === true ||
      property.approvalStatus === 'approved' ||
      property.status === 'approved'
  );

  const FallbackIcon = getPropertyFallbackIcon(typeKey);

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between h-full">
      <div>
        {/* Property Image */}
        <div className="relative h-52 w-full overflow-hidden bg-[#F8FAFC] border-b border-[#E5E7EB]">
          <Link
            to={`/rentals/${id}`}
            aria-label={`View ${property.title || property.name || typeLabel || 'property'} details`}
            className="block w-full h-full"
          >
            {rawImage && !imgError ? (
              <img
                src={rawImage}
                alt={property.title || property.name}
                loading="lazy"
                width={400}
                height={208}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full bg-[#F8FAFC] flex flex-col items-center justify-center text-[#4B5563] px-4 text-center">
                <FallbackIcon size={34} className="text-slate-300 mb-2" strokeWidth={1.75} />
                <span className="text-xs font-medium text-[#4B5563]">{typeLabel}</span>
              </div>
            )}
          </Link>

          {/* Property Type Tag */}
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 border border-[#E5E7EB] text-[11px] font-semibold text-[#111827] shadow-2xs">
            {typeLabel}
          </span>

          {/* Save Button */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavourite(id);
            }}
            aria-label={saved ? 'Remove from saved properties' : 'Save property'}
            className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/95 border border-[#E5E7EB] flex items-center justify-center hover:border-[#C8102E] transition-colors shadow-2xs"
          >
            <Heart
              size={15}
              className={saved ? 'fill-[#C8102E] text-[#C8102E]' : 'text-[#4B5563]'}
            />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 pb-3">
          {/* Prominent Pricing + Verification */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div>
              <span className="text-xl font-bold text-[#111827] tracking-tight">
                {rupee(rent)}
              </span>
              <span className="text-xs font-medium text-[#4B5563]">/{period}</span>
            </div>
            {isVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0">
                <ShieldCheck size={12} />
                Verified
              </span>
            )}
          </div>

          <Link to={`/rentals/${id}`} className="block mb-1.5">
            <h3 className="font-semibold text-[#111827] text-base leading-snug line-clamp-1 group-hover:text-[#C8102E] transition-colors">
              {property.title || property.name || 'Rental Property'}
            </h3>
          </Link>

          <div className="flex items-center gap-1.5 text-xs text-[#4B5563] mb-3">
            <MapPin size={13} className="text-[#4B5563] shrink-0" />
            <span className="truncate">{property.address ? `${property.address}, ${location}` : location}</span>
          </div>

          {/* Available specifications / facilities */}
          {(facilities.length > 0 || property.bhk || property.deposit > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {property.bhk && (
                <span className="text-[11px] font-medium bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] px-2 py-0.5 rounded">
                  {property.bhk} BHK
                </span>
              )}
              {facilities.map((f) => (
                <span
                  key={String(f)}
                  className="text-[11px] font-medium bg-[#F8FAFC] border border-[#E5E7EB] text-[#4B5563] px-2 py-0.5 rounded truncate max-w-[120px]"
                >
                  {String(f)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer: Owner + Actions */}
      <div className="px-4 py-3 border-t border-[#E5E7EB] bg-[#F8FAFC]/60 flex items-center justify-between gap-2">
        <div className="min-w-0">
          {ownerName ? (
            <span className="text-xs text-[#4B5563] truncate block">
              Owner: <strong className="font-medium text-[#111827]">{ownerName}</strong>
            </span>
          ) : property.deposit > 0 ? (
            <span className="text-xs text-[#4B5563] truncate block">
              Deposit: <strong className="font-medium text-[#111827]">{rupee(property.deposit)}</strong>
            </span>
          ) : (
            <span className="text-xs text-[#4B5563]">Direct listing</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {ownerPhone && (
            <a
              href={`tel:${ownerPhone}`}
              aria-label={`Call owner of ${property.title || 'property'}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white text-[#111827] hover:border-slate-300 transition-colors"
            >
              <Phone size={14} />
            </a>
          )}
          <Link
            to={`/rentals/${id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:text-[#9E0B22] transition-colors"
          >
            <span>View Property</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}
