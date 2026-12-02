import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, ShieldCheck, ArrowRight, Building, Wrench, Car,
  CheckCircle2, Star, Smartphone, Sparkles, Compass, Users, Clock, Download
} from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { useLocationCity } from '../context/LocationContext';
import {
  NORTH_KARNATAKA_CITIES,
  RENTAL_CATEGORIES,
  SERVICE_CATEGORIES_META,
  HOW_IT_WORKS,
  WHY_CHOOSE_ITEMS,
  LANDING_FAQS
} from '../data/northKarnatakaData';
import { SectionHeader } from '../components/ui';
import { AccommodationCard } from '../components/cards/AccommodationCard';
import { ProfessionalCard } from '../components/cards/ProfessionalCard';
import { CardSkeleton } from '../components/cards/CardSkeleton';
import FaqSection from '../components/FaqSection';

export default function Home() {
  const { city, setCity } = useLocationCity();
  const user = readUser();
  const navigate = useNavigate();

  const [searchKind, setSearchKind] = useState('rentals');
  const [searchLocation, setSearchLocation] = useState(city || '');
  const [searchQuery, setSearchQuery] = useState('');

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

  useEffect(() => {
    setSearchLocation(city || '');
  }, [city]);

  useEffect(() => {
    let active = true;

    api('properties', { query: { limit: 6 } })
      .then((data) => {
        if (active) setProperties(unwrapItems(data).slice(0, 6));
      })
      .catch((err) => {
        if (active) setPropsError(err.message);
      })
      .finally(() => {
        if (active) setLoadingProps(false);
      });

    api('services', { query: { limit: 6, status: 'published' } })
      .then((data) => {
        if (active) setServices(unwrapItems(data).slice(0, 6));
      })
      .catch((err) => {
        if (active) setServicesError(err.message);
      })
      .finally(() => {
        if (active) setLoadingServices(false);
      });

    api('providers', { query: { limit: 6 } })
      .then((data) => {
        if (active) setProviders(unwrapItems(data).slice(0, 6));
      })
      .catch(() => {
        if (active) setProviders([]);
      })
      .finally(() => {
        if (active) setLoadingProviders(false);
      });

    api('reviews')
      .then((data) => {
        if (active) setReviews(unwrapItems(data).slice(0, 6));
      })
      .catch(() => {
        if (active) setReviews([]);
      });

    api('categories')
      .then((data) => {
        if (active) setDbCategories(unwrapItems(data));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const target = searchKind === 'services' ? '/services' : '/rentals';
    const params = new URLSearchParams();
    if (searchLocation.trim()) params.set('location', searchLocation.trim());
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    navigate(`${target}?${params.toString()}`);
  };

  const listPropertyPath =
    user && ['owner', 'student', 'admin'].includes(user.role) ? '/add-property' : '/register/owner';

  return (
    <div className="bg-[#fffdfb]">
      {/* 1 & 2 & 3. HERO SECTION + MAIN SEARCH INTERFACE */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#fff5f2] via-[#fffaf7] to-[#fffdfb] border-b border-rose-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 animate-soft-enter">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-rose-200 text-[#c51d37] text-[11px] font-extrabold uppercase tracking-[0.14em] shadow-2xs mb-5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                North Karnataka · ನಿಮ್ಮ ಊರು, ನಿಮ್ಮ ಸೇವೆ
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-slate-900 leading-[1.06] mb-4">
                Everything You Need,{' '}
                <span className="text-[#c51d37]">Right Around You.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-7">
                Find rental homes, discover trusted local professionals and connect with transportation services — all in one convenient platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-7">
                <Link
                  to="/rentals"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-sm font-bold shadow-md transition-all"
                >
                  Explore Rentals
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm font-bold shadow-2xs transition-all"
                >
                  Browse Services
                </Link>
                <Link
                  to="/register/driver"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm font-bold shadow-2xs transition-all"
                >
                  Driver Onboarding
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-emerald-600" />
                  Admin-Verified Providers &amp; Drivers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-[#c51d37]" />
                  0% Brokerage Direct Owner Rentals
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Compass size={15} className="text-amber-600" />
                  14+ North Karnataka Cities &amp; Taluks
                </span>
              </div>
            </div>

            {/* Hero Visual Mosaic */}
            <div className="lg:col-span-5 animate-soft-enter">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-rose-100 bg-slate-900 aspect-[4/3] lg:aspect-[5/4]">
                <img
                  src="/assets/images/hero-home.webp"
                  alt="Modern home and neighbourhood in North Karnataka"
                  className="w-full h-full object-cover"
                  fetchpriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full text-[11px] font-extrabold text-[#c51d37] shadow-sm">
                  UK RentServe Platform
                </div>
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-white/60 shadow-lg flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#c51d37] block">
                      Active Coverage
                    </span>
                    <b className="text-sm font-extrabold text-slate-900 block">
                      {city} &amp; North Karnataka
                    </b>
                    <span className="text-xs text-slate-500">
                      Rentals · Skilled Trades · Autos &amp; Cabs
                    </span>
                  </div>
                  <Link
                    to="/rentals"
                    className="w-10 h-10 rounded-xl bg-[#c51d37] text-white flex items-center justify-center shrink-0 hover:bg-[#97142b] transition-colors"
                    aria-label="Explore rentals"
                  >
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Main Search Interface */}
          <div className="mt-8 sm:mt-10 bg-white rounded-3xl border border-slate-200/90 shadow-xl p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#c51d37]">
                  Start Your Local Search
                </span>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Your trusted local platform for rental properties, professional services and transportation.
                </p>
              </div>
              <div
                role="tablist"
                aria-label="Search category"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 shrink-0"
              >
                {[
                  ['rentals', 'Rentals', Building],
                  ['services', 'Services', Wrench]
                ].map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={searchKind === id}
                    onClick={() => setSearchKind(id)}
                    className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                      searchKind === id
                        ? 'bg-white text-[#c51d37] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
            >
              <label className="md:col-span-4 block">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Location (City, Taluk or District)
                </span>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#c51d37]" />
                  <input
                    type="text"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    placeholder="Bagalkot, Hubballi, Belagavi…"
                    className="w-full h-12 pl-10 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c51d37] text-sm text-slate-900 outline-none"
                  />
                </div>
              </label>

              <label className="md:col-span-6 block">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  {searchKind === 'rentals'
                    ? 'What kind of space?'
                    : 'Which service or professional?'}
                </span>
                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      searchKind === 'rentals'
                        ? '2BHK house, PG near college, room, shop…'
                        : 'Electrician, plumber, AC repair, cleaning…'
                    }
                    className="w-full h-12 pl-10 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#c51d37] text-sm text-slate-900 outline-none"
                  />
                </div>
              </label>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Search size={16} />
                  <span>Search</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 4. EXPLORE RENTALS (Categories) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <SectionHeader
          eyebrow="Explore Rentals"
          title="Spaces across every budget and neighbourhood"
          subtitle="Direct owner houses, apartments, student PGs, single rooms, shops, and commercial properties."
          actionText="Browse all rentals"
          actionTo="/rentals"
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {RENTAL_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
            <Link
              key={cat.id}
              to={`/rentals?type=${encodeURIComponent(cat.id)}${city ? `&location=${encodeURIComponent(city)}` : ''}`}
              className="group bg-white border border-slate-200/90 rounded-2xl p-4 hover:border-[#c51d37]/50 hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div className="w-10 h-10 rounded-xl bg-[#fff0f2] text-[#c51d37] flex items-center justify-center mb-3 group-hover:bg-[#c51d37] group-hover:text-white transition-colors">
                <Building size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#c51d37] transition-colors">
                  {cat.label}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{cat.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. FEATURED & RECENTLY ADDED PROPERTIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <SectionHeader
          eyebrow="Featured Properties"
          title="Recently added rental homes & PGs"
          subtitle="Verified listings published by property owners and student rental partners."
          actionText="View all properties"
          actionTo="/rentals"
        />

        {propsError && (
          <div className="notice error">{propsError}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {loadingProps ? (
            Array(3).fill(0).map((_, i) => <CardSkeleton key={i} type="accommodation" />)
          ) : properties.length > 0 ? (
            properties.slice(0, 6).map((prop) => (
              <AccommodationCard key={prop._id || prop.id} property={prop} />
            ))
          ) : (
            <div className="col-span-full bg-white border border-dashed border-slate-200 rounded-3xl p-8 text-center">
              <p className="text-sm font-semibold text-slate-700 mb-2">
                No published properties returned yet for this view.
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Property owners can publish houses, rooms, PGs, and shops directly with zero brokerage.
              </p>
              <Link
                to={listPropertyPath}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c51d37] text-white text-xs font-bold"
              >
                List your property
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5 & 8. EXPLORE SERVICES & POPULAR SERVICE CATEGORIES */}
      <section className="bg-slate-50/80 border-y border-slate-200/70 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Explore Services"
            title="Popular local service categories"
            subtitle="Electricians, plumbers, carpenters, painters, AC technicians, and home maintenance specialists."
            actionText="All services"
            actionTo="/services"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
            {(dbCategories.length > 0
              ? dbCategories.slice(0, 8).map((c) => {
                  const meta =
                    SERVICE_CATEGORIES_META.find(
                      (m) => m.name.toLowerCase() === String(c.name || '').toLowerCase()
                    ) || {};
                  return {
                    name: c.name,
                    kannada: meta.kannada || 'ಸ್ಥಳೀಯ ಸೇವೆ',
                    desc: c.description || meta.desc || 'Verified local service category',
                    img: meta.img || '/assets/images/hero-home.webp',
                  };
                })
              : SERVICE_CATEGORIES_META
            ).map((cat) => (
              <Link
                key={cat.name}
                to={`/services?category=${encodeURIComponent(cat.name)}`}
                className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-[#c51d37]/50 hover:shadow-lg transition-all flex flex-col"
              >
                <div className="relative h-28 sm:h-32 overflow-hidden bg-slate-100">
                  <img
                    src={cat.img}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                    <span className="text-sm font-extrabold">{cat.name}</span>
                    <span className="text-[10px] font-bold bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-full">
                      View providers
                    </span>
                  </div>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-[#c51d37] block">{cat.kannada}</span>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{cat.desc}</p>
                  </div>
                  <ArrowRight size={15} className="text-slate-400 group-hover:text-[#c51d37] shrink-0 transition-colors" />
                </div>
              </Link>
            ))}
          </div>

          {/* Recommended Services from Backend */}
          <SectionHeader
            eyebrow="Recommended Services"
            title="Available local service listings"
            actionText="Explore service directory"
            actionTo="/services"
          />

          {servicesError && <div className="notice error">{servicesError}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {loadingServices ? (
              Array(3).fill(0).map((_, i) => <CardSkeleton key={i} type="professional" />)
            ) : services.length > 0 ? (
              services.slice(0, 6).map((srv) => (
                <ProfessionalCard key={srv._id || srv.id} item={srv} kind="service" />
              ))
            ) : (
              <div className="col-span-full bg-white border border-dashed border-slate-200 rounded-3xl p-8 text-center">
                <p className="text-sm font-semibold text-slate-700 mb-2">
                  Published service listings will appear here automatically.
                </p>
                <Link to="/register/provider" className="text-xs font-bold text-[#c51d37] hover:underline">
                  Join as a verified service provider →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 12. VERIFIED PROVIDERS SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          eyebrow="Verified Providers"
          title="Trusted professionals reviewed by our team"
          subtitle="Every provider on UK RentServe undergoes identity and credential verification before approval."
          actionText="Discover providers"
          actionTo="/services"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {loadingProviders ? (
            Array(3).fill(0).map((_, i) => <CardSkeleton key={i} type="professional" />)
          ) : providers.length > 0 ? (
            providers.slice(0, 3).map((prov) => (
              <ProfessionalCard key={prov._id || prov.id} item={prov} kind="provider" />
            ))
          ) : (
            <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Growing Verified Partner Network</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Browse active service listings or register your trade to get verified on UK RentServe.
                </p>
              </div>
              <Link
                to="/register/provider"
                className="px-4 py-2.5 rounded-xl bg-[#c51d37] text-white text-xs font-bold shrink-0"
              >
                Apply as Provider
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. TRANSPORTATION ON MOBILE APP + DRIVER REGISTRATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-10 shadow-2xl overflow-hidden relative border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-3 py-1 rounded-full mb-3">
              <Car size={13} />
              Transportation · Mobile App &amp; Drivers
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Need an auto, cab, or goods van?
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-2 leading-relaxed">
              To access UK RentServe transport services, please download our mobile application.
              Independent drivers can register and complete licence verification directly on this website.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/download-app"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-sm font-bold transition-colors"
            >
              <Download size={16} />
              Download App
            </Link>
            <Link
              to="/register/driver"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-bold transition-colors"
            >
              Register as Driver
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. HOW UK RENTSERVE WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c51d37]">
            Simple &amp; Direct
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-1.5">
            How UK RentServe Works
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Designed to keep rentals, home maintenance, and local transport transparent and effortless.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs hover:shadow-md transition-shadow"
            >
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#fff0f2] text-[#c51d37] font-extrabold text-sm mb-4">
                {item.step}
              </span>
              <h3 className="font-bold text-slate-900 text-lg mb-2">{item.title}</h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. WHY CHOOSE UK RENTSERVE */}
      <section className="bg-[#fff7f4] border-y border-rose-100/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c51d37]">
                Why Choose UK RentServe
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-4 leading-tight">
                Built around trust, verification and zero middlemen.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Whether you are relocating for work or college, hiring a reliable technician, or booking a local vehicle, UK RentServe keeps every interaction accountable.
              </p>
              <div className="relative rounded-2xl overflow-hidden h-56 shadow-md">
                <img
                  src="/assets/images/hampi-karnataka.webp"
                  alt="Hampi heritage landscape in North Karnataka"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 text-white">
                  <b className="text-sm block">Rooted in North Karnataka</b>
                  <span className="text-xs text-rose-200">Empowering local communities &amp; trades</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WHY_CHOOSE_ITEMS.map((item, idx) => (
                <div
                  key={item.title}
                  className="bg-white border border-rose-100 rounded-2xl p-5 shadow-2xs"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#fff0f2] text-[#c51d37] flex items-center justify-center mb-3">
                    {idx === 0 ? <ShieldCheck size={18} /> : idx === 1 ? <Building size={18} /> : idx === 2 ? <Clock size={18} /> : <Users size={18} />}
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. NORTH KARNATAKA COVERAGE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c51d37]">
              ಕರ್ನಾಟಕದಾದ್ಯಂತ · North Karnataka Coverage
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-3">
              Serving cities, towns &amp; taluks across Uttara Karnataka.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Select a city below to explore rental homes, local professionals and available transport around that area.
            </p>
            <Link
              to="/rentals"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#c51d37] hover:underline"
            >
              Explore all locations
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {NORTH_KARNATAKA_CITIES.slice(0, 12).map((place) => (
              <button
                key={place.name}
                type="button"
                onClick={() => {
                  setCity(place.name);
                  navigate(`/rentals?location=${encodeURIComponent(place.name)}`);
                }}
                className="group text-left bg-white border border-slate-200 hover:border-[#c51d37] rounded-2xl p-3.5 transition-all hover:shadow-md flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <b className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#c51d37] block truncate">
                    {place.name}
                  </b>
                  <span className="text-[11px] text-slate-400 block truncate">{place.kannada}</span>
                </div>
                <ArrowRight size={14} className="text-slate-300 group-hover:text-[#c51d37] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 15 & 16. BECOME A PROVIDER CTA + LIST YOUR PROPERTY CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Become a Provider CTA */}
          <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col justify-between gap-6 border border-slate-800">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-rose-300 mb-2">
                <Sparkles size={13} />
                For Local Professionals &amp; Drivers
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
                Become a Verified Service Provider or Driver
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Register your trade or vehicle, complete document verification, and connect directly with customers across North Karnataka with 0% commission.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register/provider"
                className="px-5 py-2.5 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                Register as Provider
              </Link>
              <Link
                to="/register/driver"
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/20 transition-colors"
              >
                Register as Driver
              </Link>
            </div>
          </div>

          {/* List Your Property CTA */}
          <div className="rounded-3xl bg-gradient-to-br from-[#fff0f2] to-amber-50/70 border border-rose-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#c51d37] mb-2">
                <Building size={13} />
                For Property Owners &amp; Student Partners
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                List Your Rental Property for Free
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Publish houses, apartments, single rooms, PGs or commercial shops directly to verified tenants and receive instant booking requests.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={listPropertyPath}
                className="px-5 py-2.5 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                List Your Property
              </Link>
              <Link
                to="/register/student"
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold border border-slate-200 transition-colors"
              >
                Student Partner Program
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 13. VERIFIED COMMUNITY REVIEWS (FROM MONGODB) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <SectionHeader
          eyebrow="Community Voices"
          title="Trusted by residents, students & businesses"
          subtitle="Verified reviews submitted by users on UK RentServe rental and service listings."
        />

        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.slice(0, 3).map((r) => (
              <article
                key={r._id}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider bg-[#fff0f2] text-[#c51d37] px-2.5 py-1 rounded-full">
                      {r.listingType === 'property' ? 'Rental Review' : 'Service Review'}
                    </span>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array(Math.min(5, Math.max(1, Number(r.rating) || 5))).fill(0).map((_, idx) => (
                        <Star key={idx} size={13} fill="currentColor" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                    "{r.comment || 'Verified booking & service experience.'}"
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <b className="text-sm font-bold text-slate-900 block">
                    {r.reviewerId?.name || 'Verified Customer'}
                  </b>
                  <span className="text-xs text-slate-500">
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'Verified Member'}
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Community Reviews</h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Reviews written by customers after renting or booking local professionals appear here automatically.
              </p>
            </div>
            <Link
              to="/rentals"
              className="px-4 py-2 rounded-xl bg-[#fff0f2] text-[#c51d37] text-xs font-bold shrink-0"
            >
              Explore Listings →
            </Link>
          </div>
        )}
      </section>

      {/* 17. MOBILE APP DOWNLOAD SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-[#26161b] via-[#3a1923] to-[#69182c] text-white p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] bg-white/10 text-rose-200 px-3 py-1 rounded-full mb-3">
              <Smartphone size={13} />
              UK RentServe Android App
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mb-3">
              Take North Karnataka's local marketplace in your pocket.
            </h2>
            <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed max-w-2xl mb-6">
              Sign in with the same UK RentServe account on Android &amp; web. Get live ride alerts, instant service booking notifications, and direct owner chat wherever you are.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/register/customer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#c51d37] text-xs sm:text-sm font-extrabold hover:bg-rose-50 transition-colors"
              >
                Create Unified Account
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/download-app"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs sm:text-sm font-bold transition-colors"
              >
                <Download size={15} />
                Download App
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-5 max-w-xs w-full text-center">
              <img
                src="/assets/images/Logo.jpeg"
                alt="UK RentServe App"
                className="w-16 h-16 rounded-2xl mx-auto object-cover shadow-lg mb-3"
              />
              <b className="text-base font-extrabold block">UK RentServe Mobile</b>
              <span className="text-xs text-rose-200 block mt-1">
                Synced with your web account, bookings &amp; live GPS trips
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 14. FREQUENTLY ASKED QUESTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <FaqSection items={LANDING_FAQS} title="Frequently asked questions" />
      </section>
    </div>
  );
}
