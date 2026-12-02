import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ChevronRight, ArrowUpDown, Wrench } from 'lucide-react';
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

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const c = searchParams.get('category') || searchParams.get('cat');
    if (c) setSelectedCat(c);
    const q = searchParams.get('q');
    if (q != null) setQuery(q);
    const loc = searchParams.get('location');
    if (loc != null) setLocationFilter(loc);
  }, [searchParams]);

  useEffect(() => {
    api('categories')
      .then((data) => setCategories(unwrapItems(data)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const svcQuery = { limit: 50, status: 'published' };
    if (selectedCat && selectedCat !== 'All') svcQuery.category = selectedCat;
    if (locationFilter.trim()) svcQuery.location = locationFilter.trim();
    if (query.trim()) svcQuery.search = query.trim();

    const provQuery = { limit: 50 };
    if (selectedCat && selectedCat !== 'All') provQuery.category = selectedCat;
    if (locationFilter.trim()) provQuery.city = locationFilter.trim();

    Promise.allSettled([
      api('services', { query: svcQuery }),
      api('providers', { query: provQuery })
    ])
      .then(([svcRes, provRes]) => {
        if (!active) return;
        if (svcRes.status === 'fulfilled') setServices(unwrapItems(svcRes.value));
        else setError(svcRes.reason?.message || 'Could not load service listings.');

        if (provRes.status === 'fulfilled') setProviders(unwrapItems(provRes.value));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCat, locationFilter, query]);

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
    <div className="min-h-screen bg-[#fffdfb] pb-16">
      {/* Header Banner */}
      <div className="bg-white border-b border-slate-200/80 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 mb-3">
            <Link to="/" className="hover:text-[#c51d37]">Home</Link>
            <ChevronRight size={12} />
            <span className="text-[#c51d37] font-bold">Services</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Trusted Local Services &amp; Technicians
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
                Connect with verified electricians, plumbers, carpenters, painters, cleaning crews, AC &amp; appliance repair pros across North Karnataka.
              </p>
            </div>

            <Link
              to="/register/provider"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shrink-0 self-start md:self-auto"
            >
              <Wrench size={15} />
              Join as Service Provider
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search service, technician name, or work type…"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 outline-none focus:border-[#c51d37]"
              />
            </div>

            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#c51d37]" />
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="City or locality (e.g. Bagalkot, Belagavi, Hubballi)…"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 outline-none focus:border-[#c51d37]"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-5 pt-4 border-t border-slate-100">
            {categoryTabs.map((cat) => {
              const isActive = selectedCat.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCat(cat)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#c51d37] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Toggle between Service Listings and Verified Provider Profiles */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setViewMode('listings')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'listings' ? 'bg-white text-[#c51d37] shadow-2xs' : 'text-slate-600'
              }`}
            >
              Published Services ({services.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('providers')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'providers' ? 'bg-white text-[#c51d37] shadow-2xs' : 'text-slate-600'
              }`}
            >
              Verified Providers ({providers.length})
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <ArrowUpDown size={14} className="text-slate-400" />
            <select
              aria-label="Sort services"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-2 outline-none"
            >
              <option value="newest">Sort: Recommended</option>
              <option value="priceAsc">Sort: Lowest Starting Price</option>
            </select>
          </div>
        </div>

        {error && <ErrorBox message={error} />}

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
          ) : (
            <div className="col-span-full">
              <EmptyState
                title={`No ${selectedCat === 'All' ? 'service' : selectedCat} listings found`}
                description="Try switching between Published Services and Verified Providers, or clear your location/search filters."
                onReset={() => {
                  setSelectedCat('All');
                  setQuery('');
                  setLocationFilter('');
                  setSearchParams({});
                }}
              />
            </div>
          )}
        </div>

        <div className="mt-16">
          <FaqSection items={LANDING_FAQS.slice(0, 4)} title="Service booking questions" />
        </div>
      </div>
    </div>
  );
}
