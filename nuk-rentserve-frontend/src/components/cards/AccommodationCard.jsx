import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Wifi, Car, ShieldCheck, ArrowRight, Home, Heart, Building2 } from 'lucide-react';
import { useFavourites } from '../../context/FavouritesContext';
import { rupee } from '../ui';

const TYPE_LABELS = {
  house: 'House / Home',
  room: 'Rental Room',
  PG: 'PG / Hostel',
  pg: 'PG / Hostel',
  shop: 'Shop / Commercial',
};

export function AccommodationCard({ property, href }) {
  const id = property._id || property.id;
  const title = property.title || property.name || 'Rental Property';
  const rawType = String(property.type || 'house');
  const typeLabel = TYPE_LABELS[rawType] || rawType.toUpperCase();
  const location = property.location || property.city || property.address || 'North Karnataka';
  const rent = property.rent ?? property.price ?? 0;
  const period = property.rentPeriod || 'month';
  const img = property.images?.[0]?.url || property.images?.[0] || property.image || '';
  const [imgFailed, setImgFailed] = useState(false);
  const facilities = Array.isArray(property.facilities) ? property.facilities : [];
  const { isSaved, toggleFavourite } = useFavourites();
  const saved = isSaved(id);

  const handleToggleSave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(id);
  };

  return (
    <Link
      to={href || `/rentals/${id}`}
      className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-[#c51d37]/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
    >
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        {img && !imgFailed ? (
          <img
            src={img}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-100 via-rose-50/40 to-slate-200 flex flex-col items-center justify-center text-slate-400">
            <Building2 size={34} className="text-slate-300 mb-1.5" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {typeLabel}
            </span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="text-[10px] font-extrabold uppercase tracking-wider bg-slate-900/80 backdrop-blur-md text-white px-2.5 py-1 rounded-full">
            {typeLabel}
          </span>
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/95 text-emerald-700 px-2.5 py-1 rounded-full shadow-xs">
            <ShieldCheck size={12} />
            Zero Brokerage
          </span>
          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={saved ? 'Remove from saved properties' : 'Save property'}
            className={`w-7 h-7 rounded-full flex items-center justify-center shadow-xs transition-colors ${
              saved
                ? 'bg-[#c51d37] text-white'
                : 'bg-white/95 text-slate-500 hover:text-[#c51d37]'
            }`}
          >
            <Heart size={13} className={saved ? 'fill-white' : ''} />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-1 group-hover:text-[#c51d37] transition-colors mb-1.5">
            {title}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3">
            <MapPin size={13} className="text-[#c51d37] shrink-0" />
            <span className="truncate">{location}</span>
          </div>

          {facilities.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {facilities.slice(0, 3).map((f, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md"
                >
                  {String(f).toLowerCase().includes('wi-fi') && <Wifi size={10} />}
                  {String(f).toLowerCase().includes('park') && <Car size={10} />}
                  {String(f)}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">
              {property.description || 'Direct owner rental listing on UK RentServe.'}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
              Rent
            </span>
            <div className="text-base font-extrabold text-slate-900">
              {rupee(rent)}
              <span className="text-xs font-medium text-slate-500 ml-1">/ {period}</span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#fff0f2] text-[#c51d37] group-hover:bg-[#c51d37] group-hover:text-white transition-colors">
            <Home size={13} />
            Details
            <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </Link>
  );
}
