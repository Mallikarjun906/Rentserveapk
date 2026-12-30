import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Filter,
  ArrowUpDown,
  ChevronRight,
  Wifi,
  Car,
  PlusCircle,
  X,
  RotateCcw
} from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { RENTAL_CATEGORIES, LANDING_FAQS } from '../data/northKarnatakaData';
import { Chip, EmptyState, ErrorBox } from '../components/ui';
import { AccommodationCard } from '../components/cards/AccommodationCard';
import { CardSkeleton } from '../components/cards/CardSkeleton';
import FaqSection from '../components/FaqSection';

const BUDGET_RANGES = [
  { id: 'all', label: 'Any Budget', min: 0, max: Infinity },
  { id: 'under5k', label: 'Under ₹5,000', min: 0, max: 5000 },
  { id: '5k-12k', label: '₹5,000 – ₹12,000', min: 5000, max: 12000 },
  { id: '12k-25k', label: '₹12,000 – ₹25,000', min: 12000, max: 25000 },
  { id: '25k+', label: '₹25,000+', min: 25000, max: Infinity }
];

export default function Rentals() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = readUser();

  const [activeTab, setActiveTab] = useState(() => searchParams.get('type') || 'all');
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [locationFilter, setLocationFilter] = useState(() => searchParams.get('location') || '');
  const [budgetId, setBudgetId] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [facilityFilter, setFacilityFilter] = useState({
    wifi: false,
    parking: false,
    furnished: false
  });

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get('q') || '');
  const [debouncedLocation, setDebouncedLocation] = useState(() => searchParams.get('location') || '');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setDebouncedLocation(locationFilter.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [query, locationFilter]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);

  useEffect(() => {
    const t = searchParams.get('type') || 'all';
    const q = searchParams.get('q') || '';
    const loc = searchParams.get('location') || '';
    setActiveTab(t);
    if (q) {
      setQuery(q);
      setDebouncedQuery(q.trim());
    }
    if (loc) {
      setLocationFilter(loc);
      setDebouncedLocation(loc.trim());
    }
  }, [searchParams]);

  const selectedCategory = useMemo(
    () => RENTAL_CATEGORIES.find((c) => c.id.toLowerCase() === activeTab.toLowerCase()) || RENTAL_CATEGORIES[0],
    [activeTab]
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = { limit: 50 };
    if (selectedCategory.backendType) params.type = selectedCategory.backendType;
    if (debouncedLocation) params.location = debouncedLocation;
    if (debouncedQuery) params.search = debouncedQuery;

    api('properties', { query: params, signal: controller.signal, skipCache: reloadKey > 0 })
      .then((data) => {
        setItems(unwrapItems(data));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(err.message || 'Unable to load rental properties.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [selectedCategory.backendType, debouncedLocation, debouncedQuery, reloadKey]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tabId === 'all') next.delete('type');
      else next.set('type', tabId);
      return next;
    });
  };

  const resetAllFilters = () => {
    setActiveTab('all');
    setQuery('');
    setLocationFilter('');
    setBudgetId('all');
    setSortBy('newest');
    setFacilityFilter({ wifi: false, parking: false, furnished: false });
    setSearchParams({});
  };

  const hasActiveFilters =
    activeTab !== 'all' ||
    Boolean(query.trim()) ||
    Boolean(locationFilter.trim()) ||
    budgetId !== 'all' ||
    facilityFilter.wifi ||
    facilityFilter.parking ||
    facilityFilter.furnished;

  const filteredAndSorted = useMemo(() => {
    const qNeedle = query.trim().toLowerCase();
    const locNeedle = locationFilter.trim().toLowerCase();
    const catKeyword = selectedCategory.keyword || '';
    const budget = BUDGET_RANGES.find((b) => b.id === budgetId) || BUDGET_RANGES[0];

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
        if (catKeyword === 'apartment' && !['apartment', 'flat', 'bhk'].some((k) => haystack.includes(k))) {
          return false;
        }
        if (catKeyword === 'commercial' && !['commercial', 'office', 'shop', 'godown'].some((k) => haystack.includes(k))) {
          return false;
        }
      }

      const rentVal = Number(item.rent || 0);
      if (budget.id !== 'all') {
        if (rentVal < budget.min || rentVal > budget.max) return false;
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
  }, [items, query, locationFilter, selectedCategory.keyword, budgetId, facilityFilter, sortBy]);

  const listPropertyPath =
    user && ['owner', 'student', 'admin'].includes(user.role) ? '/add-property' : '/register/owner';

  return (
    <div className="min-h-screen bg-[#FFFAF5] pb-12">
      {/* Page Header */}
      <div className="bg-white border-b border-[#E5E7EB] py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#4B5563] mb-2.5">
            <Link to="/" className="hover:text-[#C8102E]">Home</Link>
            <ChevronRight size={12} />
            <span className="text-[#111827] font-semibold">Rentals</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Rental Properties Across North Karnataka
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-2xl">
                Independent houses, apartments, single rooms, PGs, shops, and commercial properties.
              </p>
            </div>

            <Link
              to={listPropertyPath}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs sm:text-sm font-semibold self-start md:self-auto shrink-0 transition-colors"
            >
              <PlusCircle size={15} />
              List a Property
            </Link>
          </div>

          {/* Search Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-5">
            <div className="sm:col-span-5 relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4B5563]" />
              <input
                type="text"
                aria-label="Search rental properties"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, 2BHK, PG, shop, landmark…"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] focus:bg-white text-sm text-[#111827] focus:border-[#C8102E]"
              />
            </div>

            <div className="sm:col-span-5 relative">
              <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#C8102E]" />
              <input
                type="text"
                aria-label="Filter by city or locality"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="City, taluk or locality (e.g. Bagalkot, Hubballi)…"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] focus:bg-white text-sm text-[#111827] focus:border-[#C8102E]"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2">
              <button
                type="button"
                aria-expanded={mobileFiltersOpen}
                aria-controls="rentals-filter-panel"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 sm:hidden"
              >
                <Filter size={14} />
                Filters
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FDF2F4] hover:border-[#C8102E] text-xs font-semibold text-[#C8102E] hidden sm:flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw size={13} />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-5 pt-4 border-t border-[#E5E7EB]">
            {RENTAL_CATEGORIES.map((tab) => {
              const isActive = activeTab.toLowerCase() === tab.id.toLowerCase();
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter Bar + Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div
          id="rentals-filter-panel"
          className={`bg-white border border-[#E5E7EB] rounded-xl p-4 mb-6 ${
            mobileFiltersOpen ? 'block' : 'hidden sm:block'
          }`}
        >
          <div className="flex items-center justify-between sm:hidden mb-3 pb-2 border-b border-[#E5E7EB]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#111827]">Filters</span>
            <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#64748B] mr-1">Facilities:</span>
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

            <div className="flex flex-wrap items-center gap-2.5 ml-auto">
              <select
                aria-label="Filter by monthly rent budget"
                value={budgetId}
                onChange={(e) => setBudgetId(e.target.value)}
                className="bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] text-xs font-semibold rounded-lg px-3 py-2 focus:border-[#C8102E]"
              >
                {BUDGET_RANGES.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>

              <div className="flex items-center gap-1.5">
                <ArrowUpDown size={14} className="text-[#4B5563]" />
                <select
                  aria-label="Sort rental listings"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] text-xs font-semibold rounded-lg px-3 py-2 focus:border-[#C8102E]"
                >
                  <option value="newest">Sort: Recently Added</option>
                  <option value="rentAsc">Sort: Rent (Low to High)</option>
                  <option value="rentDesc">Sort: Rent (High to Low)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Results Count */}
        {!loading && !error && (
          <div className="flex items-center justify-between mb-4 text-xs text-[#64748B]">
            <span>
              Showing <strong className="text-[#111827]">{filteredAndSorted.length}</strong>{' '}
              {filteredAndSorted.length === 1 ? 'property' : 'properties'}
              {locationFilter ? ` in "${locationFilter}"` : ''}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[#C8102E] font-semibold hover:underline sm:hidden"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {error && (
          <ErrorBox
            message={error}
            retryPath="properties"
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            Array(6).fill(0).map((_, i) => <CardSkeleton key={i} type="accommodation" />)
          ) : filteredAndSorted.length > 0 ? (
            filteredAndSorted.map((prop) => (
              <AccommodationCard key={prop._id || prop.id} property={prop} />
            ))
          ) : !error ? (
            <div className="col-span-full">
              <EmptyState
                title={
                  locationFilter
                    ? `No rental properties available in ${locationFilter} yet.`
                    : 'No rental properties available in this location yet.'
                }
                description="Explore other North Karnataka cities, browse local service providers, or list your own property."
                onReset={hasActiveFilters ? resetAllFilters : () => setReloadKey((k) => k + 1)}
                actionText={hasActiveFilters ? 'Clear filters & show all' : 'Refresh results'}
                secondaryTo="/services"
                secondaryText="Browse services"
              />
            </div>
          ) : null}
        </div>

        <div className="mt-14">
          <FaqSection items={LANDING_FAQS.slice(0, 4)} title="Rental & booking questions" />
        </div>
      </div>
    </div>
  );
}
