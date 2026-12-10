import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ChevronRight, ArrowUpDown, Wrench, RotateCcw } from 'lucide-react';
import { api, readToken, readUser, unwrapItems } from '../services/api';
import { SERVICE_CATEGORIES_META, LANDING_FAQS } from '../data/northKarnatakaData';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBox } from '../components/ui';
import { ProfessionalCard } from '../components/cards/ProfessionalCard';
import { CardSkeleton } from '../components/cards/CardSkeleton';
import FaqSection from '../components/FaqSection';

export default function Services() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = readUser();

  const initialCat = searchParams.get('category') || searchParams.get('cat') || 'All';
  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [locationFilter, setLocationFilter] = useState(() => searchParams.get('location') || '');
  const [viewMode, setViewMode] = useState('listings'); // 'listings' | 'providers'
  const [sortBy, setSortBy] = useState('newest');
  const [reloadKey, setReloadKey] = useState(0);

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
    const c = searchParams.get('category') || searchParams.get('cat');
    if (c) setSelectedCat(c);
    const q = searchParams.get('q');
    if (q != null) {
      setQuery(q);
      setDebouncedQuery(q.trim());
    }
    const loc = searchParams.get('location');
    if (loc != null) {
      setLocationFilter(loc);
      setDebouncedLocation(loc.trim());
    }
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    api('categories', { signal: controller.signal })
      .then((data) => setCategories(unwrapItems(data)))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError('');

    const svcQuery = { limit: 50, status: 'published' };
    if (selectedCat && selectedCat !== 'All') svcQuery.category = selectedCat;
    if (debouncedLocation) svcQuery.location = debouncedLocation;
    if (debouncedQuery) svcQuery.search = debouncedQuery;

    const provQuery = { limit: 50 };
    if (selectedCat && selectedCat !== 'All') provQuery.category = selectedCat;
    if (debouncedLocation) provQuery.city = debouncedLocation;

    Promise.allSettled([
      api('services', { query: svcQuery, signal, skipCache: reloadKey > 0 }),
      api('providers', { query: provQuery, signal, skipCache: reloadKey > 0 })
    ])
      .then(([svcRes, provRes]) => {
        if (signal.aborted) return;
        if (svcRes.status === 'fulfilled') setServices(unwrapItems(svcRes.value));
        else if (svcRes.reason?.name !== 'AbortError') {
          setError(svcRes.reason?.message || 'Could not load service listings.');
        }

        if (provRes.status === 'fulfilled') setProviders(unwrapItems(provRes.value));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [selectedCat, debouncedLocation, debouncedQuery, reloadKey]);

  const categoryTabs = useMemo(() => {
    const names = new Set(['All']);
    SERVICE_CATEGORIES_META.forEach((c) => names.add(c.name));
    categories.forEach((c) => c?.name && names.add(c.name));
    return Array.from(names);
  }, [categories]);

  const handleSelectCat = (name) => {
    setSelectedCat(name);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (name === 'All') {
        next.delete('category');
        next.delete('cat');
      } else {
        next.set('category', name);
      }
      return next;
    });
  };

  const handleBookService = async (item) => {
    if (!readToken() || !user) {
      showToast('Please sign in to book a service', 'error');
      navigate('/login', { state: { from: '/services' } });
      return;
    }
    if (!['customer', 'owner'].includes(user.role)) {
      showToast('Please use a customer account to book services.', 'error');
      return;
    }

    const cat = item.category?.name || item.categoryId?.name || item.category || item.trade || 'Home Service';
    const provId = item.providerId?._id || item.providerId || item.userId || item._id || item.id;
    const svcId = viewMode === 'listings' ? (item._id || item.id) : undefined;

    try {
      await api('bookings', {
        method: 'POST',
        body: {
          bookingType: 'service',
          category: cat,
          serviceCategory: cat,
          ...(svcId ? { serviceId: svcId } : {}),
          ...(provId ? { providerId: provId } : {}),
          location: locationFilter.trim() || user.location || 'Bagalkot',
          message: `Doorstep service visit requested for ${item.title || item.name || cat}.`
        }
      });
      showToast('Service booking request sent!', 'success');
      navigate('/my-bookings');
    } catch (err) {
      showToast(err.message || 'Unable to submit booking request.', 'error');
    }
  };

  const resetFilters = () => {
    setSelectedCat('All');
    setQuery('');
    setLocationFilter('');
    setSortBy('newest');
    setSearchParams({});
  };

  const hasFilters = selectedCat !== 'All' || Boolean(query.trim()) || Boolean(locationFilter.trim());

  const filteredList = useMemo(() => {
    const source = viewMode === 'listings' ? services : providers;
    const qNeedle = query.trim().toLowerCase();
    const locNeedle = locationFilter.trim().toLowerCase();
    const catNeedle = selectedCat === 'All' ? '' : selectedCat.toLowerCase();

    const list = source.filter((item) => {
      const cat = String(item.category?.name || item.categoryId?.name || item.category || item.trade || '').toLowerCase();
      const loc = String(item.location || item.area || item.city || item.address || '').toLowerCase();
      const hay = [
        item.title,
        item.name,
        item.fullName,
        item.description,
        item.bio,
        cat,
        loc
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (catNeedle && !cat.includes(catNeedle) && !hay.includes(catNeedle)) return false;
      if (qNeedle && !hay.includes(qNeedle)) return false;
      if (locNeedle && !loc.includes(locNeedle)) return false;
      return true;
    });

    if (sortBy === 'priceAsc') {
      list.sort((a, b) => Number(a.priceRange?.min || 0) - Number(b.priceRange?.min || 0));
    }
    return list;
  }, [viewMode, services, providers, query, locationFilter, selectedCat, sortBy]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Header Banner */}
      <div className="bg-white border-b border-[#E5E7EB] py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B] mb-2.5">
            <Link to="/" className="hover:text-[#C8102E]">Home</Link>
            <ChevronRight size={12} />
            <span className="text-[#111827] font-semibold">Services</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
                Local Services &amp; Technicians
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
                Connect with verified electricians, plumbers, carpenters, painters, cleaning teams, AC and appliance technicians across North Karnataka.
              </p>
            </div>

            <Link
              to="/register/provider"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shrink-0 self-start md:self-auto transition-colors"
            >
              <Wrench size={15} />
              Register as Service Provider
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-5">
            <div className="sm:col-span-5 relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                aria-label="Search service or technician"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search service, technician name, or work type…"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] focus:bg-white text-sm text-[#111827] outline-none focus:border-[#C8102E]"
              />
            </div>

            <div className="sm:col-span-5 relative">
              <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#C8102E]" />
              <input
                type="text"
                aria-label="Filter by city or locality"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="City or locality (e.g. Bagalkot, Belagavi, Hubballi)…"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] focus:bg-white text-sm text-[#111827] outline-none focus:border-[#C8102E]"
              />
            </div>

            <div className="sm:col-span-2 flex items-center">
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FDF2F4] hover:border-[#C8102E] text-xs font-semibold text-[#C8102E] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw size={13} />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-5 pt-4 border-t border-[#E5E7EB]">
            {categoryTabs.map((cat) => {
              const isActive = selectedCat.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCat(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setViewMode('listings')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'listings' ? 'bg-white text-[#C8102E] shadow-2xs border border-[#E5E7EB]' : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Published Services ({services.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('providers')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'providers' ? 'bg-white text-[#C8102E] shadow-2xs border border-[#E5E7EB]' : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Service Providers ({providers.length})
            </button>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {!loading && !error && (
              <span className="text-xs text-[#64748B] hidden sm:inline">
                <strong className="text-[#111827]">{filteredList.length}</strong> results
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown size={14} className="text-[#64748B]" />
              <select
                aria-label="Sort services"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] text-xs font-semibold rounded-lg px-3 py-2 outline-none focus:border-[#C8102E]"
              >
                <option value="newest">Sort: Recommended</option>
                <option value="priceAsc">Sort: Lowest Starting Price</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <ErrorBox
            message={error}
            retryPath="services"
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            Array(6).fill(0).map((_, i) => <CardSkeleton key={i} type="professional" />)
          ) : filteredList.length > 0 ? (
            filteredList.map((item) => (
              <ProfessionalCard
                key={item._id || item.id}
                item={item}
                kind={viewMode === 'providers' ? 'provider' : 'service'}
                onBook={handleBookService}
              />
            ))
          ) : !error ? (
            <div className="col-span-full">
              <EmptyState
                title={`No ${selectedCat === 'All' ? 'service' : selectedCat} listings available yet.`}
                description="Try switching between Published Services and Service Providers, explore other locations, or register as a provider."
                onReset={hasFilters ? resetFilters : () => setReloadKey((k) => k + 1)}
                actionText={hasFilters ? 'Clear filters' : 'Refresh results'}
                secondaryTo="/rentals"
                secondaryText="Browse rentals"
              />
            </div>
          ) : null}
        </div>

        <div className="mt-14">
          <FaqSection items={LANDING_FAQS.slice(0, 4)} title="Service booking questions" />
        </div>
      </div>
    </div>
  );
}
