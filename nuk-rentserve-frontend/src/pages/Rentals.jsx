import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, MapPin, Filter, ArrowUpDown, ChevronRight, Wifi, Car, PlusCircle
} from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { RENTAL_CATEGORIES, LANDING_FAQS } from '../data/northKarnatakaData';
import { Chip, EmptyState, ErrorBox } from '../components/ui';
import { AccommodationCard } from '../components/cards/AccommodationCard';
import { CardSkeleton } from '../components/cards/CardSkeleton';
import FaqSection from '../components/FaqSection';

export default function Rentals() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = readUser();

  const [activeTab, setActiveTab] = useState(() => searchParams.get('type') || 'all');
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [locationFilter, setLocationFilter] = useState(() => searchParams.get('location') || '');
  const [sortBy, setSortBy] = useState('newest');
  const [facilityFilter, setFacilityFilter] = useState({
    wifi: false,
    parking: false,
    furnished: false
  });

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = searchParams.get('type') || 'all';
    const q = searchParams.get('q') || '';
    const loc = searchParams.get('location') || '';
    setActiveTab(t);
    if (q) setQuery(q);
    if (loc) setLocationFilter(loc);
  }, [searchParams]);

  const selectedCategory = useMemo(
    () => RENTAL_CATEGORIES.find((c) => c.id.toLowerCase() === activeTab.toLowerCase()) || RENTAL_CATEGORIES[0],
    [activeTab]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = { limit: 50 };
    if (selectedCategory.backendType) params.type = selectedCategory.backendType;
    if (locationFilter.trim()) params.location = locationFilter.trim();
    if (query.trim()) params.search = query.trim();

    api('properties', { query: params })
      .then((data) => {
        if (active) setItems(unwrapItems(data));
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load rental properties.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory.backendType, locationFilter, query]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tabId === 'all') next.delete('type');
      else next.set('type', tabId);
      return next;
    });
  };

  const filteredAndSorted = useMemo(() => {
    const qNeedle = query.trim().toLowerCase();
    const locNeedle = locationFilter.trim().toLowerCase();
    const catKeyword = selectedCategory.keyword || '';

    const filtered = items.filter((item) => {
      const haystack = [
        item.title,
        item.description,
        item.location,
        item.address,
        item.type
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (qNeedle && !haystack.includes(qNeedle)) return false;
      if (locNeedle && !String(item.location || item.address || '').toLowerCase().includes(locNeedle)) {
        return false;
      }
      if (catKeyword && !haystack.includes(catKeyword)) {
        // Keep matching backend type items if user explicitly selected apartment/commercial
        if (catKeyword === 'apartment' && !['apartment', 'flat', 'bhk'].some((k) => haystack.includes(k))) {
          return false;
        }
        if (catKeyword === 'commercial' && !['commercial', 'office', 'shop', 'godown'].some((k) => haystack.includes(k))) {
          return false;
        }
      }

      const facs = (item.facilities || []).map((f) => String(f).toLowerCase());
      if (facilityFilter.wifi && !facs.some((f) => f.includes('wi-fi') || f.includes('wifi'))) return false;
      if (facilityFilter.parking && !facs.some((f) => f.includes('park'))) return false;
      if (facilityFilter.furnished && !facs.some((f) => f.includes('furnish'))) return false;

      return true;
    });

    if (sortBy === 'rentAsc') {
      filtered.sort((a, b) => Number(a.rent || 0) - Number(b.rent || 0));
    } else if (sortBy === 'rentDesc') {
      filtered.sort((a, b) => Number(b.rent || 0) - Number(a.rent || 0));
    }

    return filtered;
  }, [items, query, locationFilter, selectedCategory.keyword, facilityFilter, sortBy]);

  const listPropertyPath =
    user && ['owner', 'student', 'admin'].includes(user.role) ? '/add-property' : '/register/owner';

  return (
    <div className="min-h-screen bg-[#fffdfb] pb-16">
      {/* Header Banner */}
      <div className="bg-white border-b border-slate-200/80 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 mb-3">
            <Link to="/" className="hover:text-[#c51d37] transition-colors">Home</Link>
            <ChevronRight size={12} />
            <span className="text-[#c51d37] font-bold">Rentals</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Rental Properties Across North Karnataka
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
                Browse verified houses, apartments, single rooms, student PGs, shops, and commercial spaces directly from owners with 0% brokerage.
              </p>
            </div>

            <Link
              to={listPropertyPath}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-xs sm:text-sm font-bold shadow-xs self-start md:self-auto shrink-0 transition-colors"
            >
              <PlusCircle size={15} />
              List a Property
            </Link>
          </div>

          {/* Search Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, 2BHK, PG, shop, landmark…"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 outline-none focus:border-[#c51d37]"
              />
            </div>

            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#c51d37]" />
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter by city, taluk or locality (e.g. Bagalkot, Hubballi)…"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 outline-none focus:border-[#c51d37]"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-5 pt-4 border-t border-slate-100">
            {RENTAL_CATEGORIES.map((tab) => {
              const isActive = activeTab.toLowerCase() === tab.id.toLowerCase();
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#c51d37] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Filter size={13} /> Facilities:
            </span>
            <Chip
              active={facilityFilter.wifi}
              onClick={() => setFacilityFilter((f) => ({ ...f, wifi: !f.wifi }))}
            >
              <Wifi size={13} />
              Wi-Fi
            </Chip>
            <Chip
              active={facilityFilter.parking}
              onClick={() => setFacilityFilter((f) => ({ ...f, parking: !f.parking }))}
            >
              <Car size={13} />
              Parking
            </Chip>
            <Chip
              active={facilityFilter.furnished}
              onClick={() => setFacilityFilter((f) => ({ ...f, furnished: !f.furnished }))}
            >
              Furnished
            </Chip>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <ArrowUpDown size={14} className="text-slate-400" />
            <select
              aria-label="Sort rental listings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-2 outline-none"
            >
              <option value="newest">Sort: Recently Added</option>
              <option value="rentAsc">Sort: Rent (Low to High)</option>
              <option value="rentDesc">Sort: Rent (High to Low)</option>
            </select>
          </div>
        </div>

        {error && <ErrorBox message={error} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array(6).fill(0).map((_, i) => <CardSkeleton key={i} type="accommodation" />)
          ) : filteredAndSorted.length > 0 ? (
            filteredAndSorted.map((prop) => (
              <AccommodationCard key={prop._id || prop.id} property={prop} />
            ))
          ) : (
            <div className="col-span-full">
              <EmptyState
                title="No rental properties match your filters"
                description="Try clearing your search or facility filters, or explore all cities in North Karnataka."
                onReset={() => {
                  setActiveTab('all');
                  setQuery('');
                  setLocationFilter('');
                  setFacilityFilter({ wifi: false, parking: false, furnished: false });
                  setSearchParams({});
                }}
              />
            </div>
          )}
        </div>

        <div className="mt-16">
          <FaqSection items={LANDING_FAQS.slice(0, 4)} title="Rental & booking questions" />
        </div>
      </div>
    </div>
  );
}
