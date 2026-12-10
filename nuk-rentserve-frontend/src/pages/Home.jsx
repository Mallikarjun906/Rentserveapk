import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  ArrowRight,
  Home as HomeIcon,
  Building2,
  BedDouble,
  Users,
  Store,
  Briefcase,
  Wrench,
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Sparkles,
  Wind,
  Settings,
  CheckCircle2,
  Star,
  PlusCircle,
  Smartphone
} from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { useLocationCity } from '../context/LocationContext';
import {
  NORTH_KARNATAKA_CITIES,
  RENTAL_CATEGORIES,
  SERVICE_CATEGORIES_META,
  HOW_IT_WORKS
} from '../data/northKarnatakaData';
import { SectionHeader, EmptyState, ErrorBox } from '../components/ui';
import { AccommodationCard } from '../components/cards/AccommodationCard';
import { ProfessionalCard } from '../components/cards/ProfessionalCard';
import { CardSkeleton } from '../components/cards/CardSkeleton';

const RENTAL_VISUALS = {
  house: { icon: HomeIcon, img: '/assets/images/hero-indian-home.webp' },
  apartment: { icon: Building2, img: '/assets/images/apt-bangalore.webp' },
  room: { icon: BedDouble, img: '/assets/images/apartment-interior2.webp' },
  PG: { icon: Users, img: '/assets/images/cat-pg-hostel.webp' },
  shop: { icon: Store, img: '/assets/images/cat-commercial-shop.webp' },
  commercial: { icon: Briefcase, img: '/assets/images/mumbai-apt.webp' }
};

function getServiceCategoryIcon(name = '') {
  const n = String(name).toLowerCase();
  if (n.includes('electr')) return Zap;
  if (n.includes('plumb')) return Droplets;
  if (n.includes('carpent')) return Hammer;
  if (n.includes('paint')) return Paintbrush;
  if (n.includes('clean')) return Sparkles;
  if (n.includes('ac')) return Wind;
  if (n.includes('appli')) return Settings;
  return Wrench;
}

export default function Home() {
  const { city, setCity } = useLocationCity();
  const user = readUser();
  const navigate = useNavigate();

  const [properties, setProperties] = useState([]);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [loadingProps, setLoadingProps] = useState(true);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [propsError, setPropsError] = useState('');
  const [servicesError, setServicesError] = useState('');
  const [providersError, setProvidersError] = useState('');

  const loadProperties = (signal, { skipCache = false } = {}) => {
    setLoadingProps(true);
    setPropsError('');
    api('properties', { query: { limit: 6 }, signal, skipCache })
      .then((data) => {
        setProperties(unwrapItems(data).slice(0, 6));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setPropsError(err.message || 'Unable to load properties right now.');
      })
      .finally(() => {
        if (!signal?.aborted) setLoadingProps(false);
      });
  };

  const loadServices = (signal, { skipCache = false } = {}) => {
    setLoadingServices(true);
    setServicesError('');
    api('services', { query: { limit: 6, status: 'published' }, signal, skipCache })
      .then((data) => {
        setServices(unwrapItems(data).slice(0, 6));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setServicesError(err.message || 'Unable to load services right now.');
      })
      .finally(() => {
        if (!signal?.aborted) setLoadingServices(false);
      });
  };

  const loadProviders = (signal, { skipCache = false } = {}) => {
    setLoadingProviders(true);
    setProvidersError('');
    api('providers', { query: { limit: 6 }, signal, skipCache })
      .then((data) => {
        setProviders(unwrapItems(data).slice(0, 6));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setProvidersError(err.message || 'Unable to load service providers right now.');
      })
      .finally(() => {
        if (!signal?.aborted) setLoadingProviders(false);
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    loadProperties(signal);
    loadServices(signal);
    loadProviders(signal);

    api('reviews', { signal })
      .then((data) => {
        setReviews(unwrapItems(data).slice(0, 6));
      })
      .catch(() => {});

    api('categories', { signal })
      .then((data) => {
        setDbCategories(unwrapItems(data));
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const listPropertyPath =
    user && ['owner', 'student', 'admin'].includes(user.role) ? '/add-property' : '/register/owner';

  const serviceCategories =
    dbCategories.length > 0
      ? dbCategories.slice(0, 8).map((c) => {
        const meta =
          SERVICE_CATEGORIES_META.find(
            (m) => m.name.toLowerCase() === String(c.name || '').toLowerCase()
          ) || {};
        return {
          name: c.name,
          kannada: meta.kannada || 'ಸ್ಥಳೀಯ ಸೇವೆ',
          desc: c.description || meta.desc || 'Verified local service category',
          img: meta.img || '/assets/images/hero-indian-home.webp'
        };
      })
      : SERVICE_CATEGORIES_META;

  return (
    <div className="bg-[#FFFAF5] text-[#374151]">
      {/* 1. PREMIUM HERO SECTION (NO DUPLICATE SEARCH BAR) */}
      <section className="bg-[#FFFAF5] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 animate-soft-enter">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#374151] mb-4">

              </div>

              <h1 className="font-heading text-[34px] sm:text-[44px] lg:text-[56px] font-extrabold tracking-[-0.025em] leading-[1.08] mb-5">
                <span className="block text-[#111827]">Your Next Home.</span>
                <span className="block text-[#C8102E] mt-1">Your Trusted Local Experts.</span>
              </h1>

              <p className="text-base sm:text-lg font-normal text-[#374151] leading-[1.65] max-w-xl mb-8">
                Discover rental properties and connect with skilled local professionals across North Karnataka. Everything you need, closer to home.
              </p>

              {/* Two Professional Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  to="/rentals"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white font-semibold text-base shadow-card hover:shadow-card-hover transition-all"
                >
                  <span>Explore Rentals</span>
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white hover:bg-[#FFFAF5] text-[#111827] border border-[#E5E7EB] hover:border-[#111827]/30 font-semibold text-base shadow-card hover:shadow-card-hover transition-all"
                >
                  <span>Find Local Services</span>
                </Link>
              </div>

              {/* Subtle Trust Section */}
              <div className="mt-9 pt-6 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-sm font-medium text-[#374151]">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={17} className="text-[#C8102E] shrink-0" />
                  <span>Admin-reviewed service providers</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-[#C8102E] shrink-0" />
                  <span>Direct property owner contact</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin size={17} className="text-[#F4B400] shrink-0" />
                  <span>Local community focused</span>
                </div>
              </div>
            </div>

            {/* Right Column: Clean Editorial Photography */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 h-56 sm:h-64 lg:h-72 rounded-xl overflow-hidden border border-[#E5E7EB] shadow-hero bg-white">
                  <img
                    src="/assets/images/hero-indian-home.webp"
                    alt="Modern Indian residential home in North Karnataka"
                    className="w-full h-full object-cover"
                    fetchpriority="high"
                    width="1280"
                    height="720"
                  />
                </div>
                <div className="h-36 sm:h-44 rounded-xl overflow-hidden border border-[#E5E7EB] shadow-hero bg-white">
                  <img
                    src="/assets/images/apartment-interior2.webp"
                    alt="Furnished apartment living space"
                    className="w-full h-full object-cover"
                    width="800"
                    height="533"
                  />
                </div>
                <div className="h-36 sm:h-44 rounded-xl overflow-hidden border border-[#E5E7EB] shadow-hero bg-white">
                  <img
                    src="/assets/images/cat-plumber.webp"
                    alt="Skilled local home service specialist at work"
                    className="w-full h-full object-cover object-top"
                    width="960"
                    height="720"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE RENTAL CATEGORIES */}
      <section className="bg-white border-b border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Rentals"
            title="Explore rental categories"
            subtitle="Independent houses, apartments, single rooms, PGs, shops, and commercial spaces."
            actionText="All rentals"
            actionTo="/rentals"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {RENTAL_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
              const visual = RENTAL_VISUALS[cat.id] || {
                icon: Building2,
                img: '/assets/images/hero-indian-home.webp'
              };
              const CatIcon = visual.icon;
              return (
                <Link
                  key={cat.id}
                  to={`/rentals?type=${encodeURIComponent(cat.id)}${city ? `&location=${encodeURIComponent(city)}` : ''}`}
                  className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all flex flex-col"
                >
                  <div className="h-28 w-full overflow-hidden bg-[#FFFAF5] border-b border-[#E5E7EB]">
                    <img
                      src={visual.img}
                      alt={cat.label}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div className="flex items-center gap-2 mb-1.5">
                      <CatIcon size={16} className="text-[#C8102E] shrink-0" />
                      <h3 className="font-bold text-[#111827] text-sm sm:text-base group-hover:text-[#C8102E] transition-colors truncate">
                        {cat.label}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4B5563] line-clamp-1">{cat.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. DISCOVER LOCAL SERVICES */}
      <section className="bg-[#FFFAF5] border-b border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Home & Local Services"
            title="Discover local services"
            subtitle="Electricians, plumbers, carpenters, painters, AC technicians, and appliance repair specialists."
            actionText="All services"
            actionTo="/services"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 mb-14">
            {serviceCategories.map((cat) => {
              const Icon = getServiceCategoryIcon(cat.name);
              return (
                <Link
                  key={cat.name}
                  to={`/services?category=${encodeURIComponent(cat.name)}`}
                  className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all flex flex-col"
                >
                  <div className="h-36 overflow-hidden bg-[#FFFAF5] border-b border-[#E5E7EB]">
                    <img
                      src={cat.img}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Icon size={15} className="text-[#C8102E] shrink-0" />
                        <h3 className="font-bold text-[#111827] text-sm sm:text-base group-hover:text-[#C8102E] truncate">
                          {cat.name}
                        </h3>
                      </div>
                      <span className="text-xs font-medium text-[#374151] block">
                        {cat.kannada}
                      </span>
                      <p className="text-xs sm:text-sm text-[#4B5563] truncate mt-1">{cat.desc}</p>
                    </div>
                    <ArrowRight size={15} className="text-[#4B5563] group-hover:text-[#C8102E] shrink-0 mt-1" />
                  </div>
                </Link>
              );
            })}
          </div>

          <SectionHeader
            eyebrow="Live Services"
            title="Available service listings"
            actionText="View service directory"
            actionTo="/services"
          />

          {servicesError && (
            <ErrorBox
              message={servicesError}
              retryPath="services"
              onRetry={() => loadServices(undefined, { skipCache: true })}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {loadingServices ? (
              Array(3).fill(0).map((_, i) => <CardSkeleton key={i} type="professional" />)
            ) : services.length > 0 ? (
              services.slice(0, 6).map((srv) => (
                <ProfessionalCard key={srv._id || srv.id} item={srv} kind="service" />
              ))
            ) : !servicesError ? (
              <div className="col-span-full">
                <EmptyState
                  title="No service listings available in this view yet."
                  description="Check back soon or join UK RentServe as a verified local technician."
                  secondaryTo="/register/provider"
                  secondaryText="Register as a provider"
                  icon={<Wrench size={24} />}
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 4. RECENTLY ADDED RENTAL PROPERTIES */}
      <section className="bg-white border-b border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Featured Rentals"
            title="Recently added rental properties"
            subtitle="Live listings posted by property owners and student partners across North Karnataka."
            actionText="Explore rentals"
            actionTo="/rentals"
          />

          {propsError && (
            <ErrorBox
              message={propsError}
              retryPath="properties"
              onRetry={() => loadProperties(undefined, { skipCache: true })}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {loadingProps ? (
              Array(3).fill(0).map((_, i) => <CardSkeleton key={i} type="accommodation" />)
            ) : properties.length > 0 ? (
              properties.slice(0, 6).map((prop) => (
                <AccommodationCard key={prop._id || prop.id} property={prop} />
              ))
            ) : !propsError ? (
              <div className="col-span-full">
                <EmptyState
                  title="No rental properties available in this location yet."
                  description="Explore listings in nearby North Karnataka cities, browse local services, or list your own property."
                  secondaryTo={listPropertyPath}
                  secondaryText="List your property"
                  actionText="Explore all locations"
                  onReset={() => {
                    setCity('');
                    navigate('/rentals');
                  }}
                  icon={<HomeIcon size={24} />}
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 5. LOCAL SERVICE PROVIDERS */}
      <section className="bg-[#FFFAF5] border-b border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Trusted Professionals"
            title="Local service providers"
            subtitle="Service providers undergo identity and credential review before receiving customer requests."
            actionText="Browse providers"
            actionTo="/services"
          />

          {providersError && (
            <ErrorBox
              message={providersError}
              retryPath="providers"
              onRetry={() => loadProviders(undefined, { skipCache: true })}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {loadingProviders ? (
              Array(3).fill(0).map((_, i) => <CardSkeleton key={i} type="professional" />)
            ) : providers.length > 0 ? (
              providers.slice(0, 3).map((prov) => (
                <ProfessionalCard key={prov._id || prov.id} item={prov} kind="provider" />
              ))
            ) : !providersError ? (
              <div className="col-span-full">
                <EmptyState
                  title="No provider profiles available yet."
                  description="Local technicians can apply and upload verification documents to appear here."
                  secondaryTo="/register/provider"
                  secondaryText="Register as provider"
                  icon={<Users size={24} />}
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 6. HOW UK RENTSERVE WORKS */}
      <section className="bg-white border-b border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <SectionHeader
              eyebrow="Simple Workflow"
              title="How UK RentServe works"
              subtitle="Clear discovery and direct communication for North Karnataka households and businesses."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="bg-[#FFFAF5] border border-[#E5E7EB] rounded-xl p-6 shadow-card"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full bg-[#F4B400]" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="font-bold text-[#111827] text-lg mb-2">{item.title}</h3>
                  <p className="text-sm sm:text-base text-[#374151] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 border-t border-[#E5E7EB]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                  North Karnataka Coverage
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-[#111827] mt-1">
                  Serving cities &amp; taluks across Uttara Karnataka
                </h2>
              </div>
              <span className="text-sm text-[#4B5563]">
                Select a location to browse listings nearby
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
              {NORTH_KARNATAKA_CITIES.slice(0, 10).map((place) => (
                <button
                  key={place.name}
                  type="button"
                  onClick={() => {
                    setCity(place.name);
                    navigate(`/rentals?location=${encodeURIComponent(place.name)}`);
                  }}
                  className="group text-left bg-[#FFFAF5] border border-[#E5E7EB] hover:border-[#C8102E] rounded-lg px-3.5 py-3 shadow-card hover:shadow-card-hover transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <b className="text-sm font-semibold text-[#111827] group-hover:text-[#C8102E] block truncate">
                      {place.name}
                    </b>
                    <span className="text-xs text-[#4B5563] block truncate">{place.kannada}</span>
                  </div>
                  <ArrowRight size={14} className="text-[#4B5563] group-hover:text-[#C8102E] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. LIST YOUR PROPERTY OR REGISTER AS A PROVIDER */}
      <section className="bg-[#FFFAF5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeader
            eyebrow="Join UK RentServe"
            title="List your property or register as a provider"
            subtitle="Connect directly with residents, families, students, and local businesses across North Karnataka."
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 shadow-card flex flex-col justify-between gap-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#C8102E] block mb-2">
                  Property Owners &amp; Student Partners
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#111827] mb-2.5">
                  List your rental property directly
                </h3>
                <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                  Publish independent houses, apartments, single rooms, PGs, or commercial spaces and receive tenant enquiries directly.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={listPropertyPath}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold transition-colors"
                >
                  <PlusCircle size={16} />
                  List Your Property
                </Link>
                <Link
                  to="/register/student"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E5E7EB] bg-[#FFFAF5] hover:bg-white text-[#111827] text-sm font-semibold transition-colors"
                >
                  Student Partner Program
                </Link>
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 shadow-card flex flex-col justify-between gap-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#C8102E] block mb-2">
                  Service Providers &amp; Drivers
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#111827] mb-2.5">
                  Register your service or vehicle
                </h3>
                <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
                  Create a verified provider or driver profile and manage requests through your dashboard. Customers can access transport rides on our mobile app.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/register/provider"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                >
                  Register as Provider
                </Link>
                <Link
                  to="/register/driver"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E5E7EB] bg-[#FFFAF5] hover:bg-white text-[#111827] text-sm font-semibold transition-colors"
                >
                  Register as Driver
                </Link>
                <Link
                  to="/download-app"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg text-[#C8102E] hover:underline text-sm font-semibold"
                >
                  <Smartphone size={15} />
                  Mobile App
                </Link>
              </div>
            </div>
          </div>

          {/* Real database reviews (only rendered when records exist) */}
          {reviews.length > 0 && (
            <div className="pt-4">
              <SectionHeader
                eyebrow="Reviews"
                title="Customer feedback from listings"
                subtitle="Genuine reviews submitted by registered customers on UK RentServe."
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {reviews.slice(0, 3).map((r) => (
                  <article
                    key={r._id}
                    className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-card flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                          {r.listingType === 'property' ? 'Rental Review' : 'Service Review'}
                        </span>
                        <div className="flex items-center gap-0.5 text-[#F4B400]">
                          {Array(Math.min(5, Math.max(1, Number(r.rating) || 5)))
                            .fill(0)
                            .map((_, idx) => (
                              <Star key={idx} size={14} fill="currentColor" />
                            ))}
                        </div>
                      </div>
                      {r.comment && (
                        <p className="text-sm text-[#374151] leading-relaxed mb-4">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-[#E5E7EB] text-xs">
                      <b className="font-semibold text-[#111827] block">
                        {r.reviewerId?.name || 'Registered Customer'}
                      </b>
                      {r.createdAt && (
                        <span className="text-[#4B5563]">
                          {new Date(r.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
