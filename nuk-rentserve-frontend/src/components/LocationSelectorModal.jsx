import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { MapPin, X, Check, Search, Navigation } from 'lucide-react';
import { NORTH_KARNATAKA_CITIES } from '../data/northKarnatakaData';
import { EDITORIAL_EASE } from './MotionPrimitives';

export function LocationSelectorModal({ isOpen, onClose, currentCity, onSelectCity }) {
  const [search, setSearch] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  const needle = search.toLowerCase().trim();
  const filtered = NORTH_KARNATAKA_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(needle) ||
      c.district.toLowerCase().includes(needle) ||
      c.kannada.includes(search.trim())
  );

  const handleDetectGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Browser GPS location is unavailable on this device. Please select a city below.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
          );
          if (!res.ok) throw new Error('Reverse geocoding failed');
          const data = await res.json();
          const detected =
            data?.address?.city ||
            data?.address?.town ||
            data?.address?.state_district;
          if (!detected) throw new Error('City not detected');
          onSelectCity(detected);
          onClose();
        } catch {
          setGpsError('Could not resolve your city name from GPS coordinates. Please choose a city below.');
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        setDetecting(false);
        if (err?.code === 1) {
          setGpsError('Location permission denied. Allow browser location access or select a city manually.');
        } else {
          setGpsError('GPS position is currently unavailable. Please select a city manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
        >
          <m.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="relative w-full max-w-md rounded-xl bg-white border border-[#E5E7EB] p-6 shadow-hover overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center shrink-0">
              <MapPin size={20} />
            </div>
            <div>
              <h2 id="location-modal-title" className="font-extrabold text-[#111827] text-lg leading-tight">
                Select your city or town
              </h2>
              <p className="text-xs text-[#4B5563]">
                North Karnataka coverage · ಉತ್ತರ ಕರ್ನಾಟಕ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location selector"
            className="w-8 h-8 rounded-full bg-slate-100 text-[#4B5563] hover:text-[#111827] flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="relative mb-3">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4B5563]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Bagalkot, Hubballi, Belagavi, Vijayapura…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-[#111827] text-sm focus:ring-2 focus:ring-[#C8102E]/20 focus:border-[#C8102E]"
            autoFocus
          />
        </div>

        <button
          type="button"
          onClick={handleDetectGps}
          disabled={detecting}
          className="w-full mb-3 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-rose-200 bg-[#FDF2F4] text-[#C8102E] text-xs font-bold hover:bg-[#ffe3e7] transition-colors"
        >
          <Navigation size={14} />
          {detecting ? 'Detecting your location…' : 'Use Current GPS Location'}
        </button>

        {gpsError && (
          <div className="mb-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
            {gpsError}
          </div>
        )}

        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          {filtered.map((city) => {
            const isSelected = currentCity.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => {
                  onSelectCity(city.name);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-sm transition-all ${
                  isSelected
                    ? 'bg-[#C8102E] text-white font-bold shadow-xs'
                    : 'text-slate-800 hover:bg-slate-100 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin size={15} className={isSelected ? 'text-white shrink-0' : 'text-slate-400 shrink-0'} />
                  <span className="truncate">{city.name}</span>
                  <span className={`text-[11px] truncate ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                    {city.kannada}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {city.tag}
                  </span>
                  {isSelected && <Check size={15} strokeWidth={3} />}
                </div>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="text-center py-6">
              <p className="text-xs text-slate-500 mb-2">No matching city in quick list.</p>
              {search.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCity(search.trim());
                    onClose();
                  }}
                  className="text-xs font-bold text-[#C8102E] hover:underline"
                >
                  Use "{search.trim()}" as location
                </button>
              )}
            </div>
          )}
          </div>
        </m.div>
      </m.div>
      )}
    </AnimatePresence>
  );
}
