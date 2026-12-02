import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  MapPin, Search, ChevronDown, LogOut, Bell, Calendar,
  Building, Wrench, Car, Home as HomeIcon, HelpCircle, Menu, X,
  ShieldCheck, Phone, LayoutDashboard, MessageSquare
} from 'lucide-react';
import { api, logoutSession, readToken, readUser } from '../services/api';
import { getSocket } from '../services/socket';
import { useLocationCity } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';
import { LocationSelectorModal } from './LocationSelectorModal';
import { MobileBottomNav } from './MobileBottomNav';
import { openCookiePreferences } from './CookieBanner';

const ROLE_HOME = {
  admin: '/admin',
  provider: '/provider/dashboard',
  driver: '/driver/dashboard',
  student: '/student/dashboard',
  owner: '/owner/dashboard',
  customer: '/dashboard'
};

export default function Layout({ children }) {
  const [user, setUser] = useState(() => readUser());
  const { city, setCity } = useLocationCity();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState('rentals');
  const [unreadMessages, setUnreadMessages] = useState(0);

  const userMenuRef = useRef(null);

  useEffect(() => {
    const fetchUnread = () => {
      if (!readUser() || !readToken()) {
        setUnreadMessages(0);
        return;
      }
      api('chat/unread-count')
        .then((d) => setUnreadMessages(Number(d?.unreadCount || 0)))
        .catch(() => {});
    };

    const sync = () => {
      setUser(readUser());
      fetchUnread();
    };
    fetchUnread();
    window.addEventListener('nuk-auth-change', sync);
    window.addEventListener('storage', sync);

    const socket = readToken() ? getSocket() : null;
    if (socket) {
      socket.on('chat:new_message', fetchUnread);
      socket.on('chat:messages_read', fetchUnread);
    }

    return () => {
      window.removeEventListener('nuk-auth-change', sync);
      window.removeEventListener('storage', sync);
      if (socket) {
        socket.off('chat:new_message', fetchUnread);
        socket.off('chat:messages_read', fetchUnread);
      }
    };
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const logout = async () => {
    await logoutSession();
    setUser(null);
    setUserMenuOpen(false);
    setMenuOpen(false);
    showToast('Signed out successfully.');
    navigate('/login', { replace: true });
  };

  const handleSelectCity = (nextCity) => {
    setCity(nextCity);
    showToast(`Location updated to ${nextCity}`, 'success');
  };

  const handleHeaderSearch = (e) => {
    e.preventDefault();
    const target = searchScope === 'services' ? '/services' : '/rentals';
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (city) params.set('location', city);
    navigate(`${target}?${params.toString()}`);
  };

  const role = user?.role;
  const isProvider = role === 'provider';
  const isDriver = role === 'driver';
  const isStudent = role === 'student';
  const isAdmin = role === 'admin';
  const isOwner = role === 'owner';

  const brandLink = role ? ROLE_HOME[role] || '/' : '/';

  const primaryLinks = isProvider
    ? [
        { to: '/provider/dashboard', label: 'Provider Dashboard', icon: LayoutDashboard },
        { to: '/provider/contact-support', label: 'Contact Support', icon: HelpCircle }
      ]
    : isDriver
    ? [
        { to: '/driver/dashboard', label: 'Driver Dashboard', icon: LayoutDashboard },
        { to: '/about', label: 'About Us', icon: HelpCircle },
        { to: '/contact', label: 'Support', icon: HelpCircle }
      ]
    : isStudent
    ? [
        { to: '/student/dashboard', label: 'Student Dashboard', icon: LayoutDashboard },
        { to: '/rentals', label: 'Rentals & PGs', icon: Building }
      ]
    : isAdmin
    ? [
        { to: '/admin', label: 'Admin Console', icon: ShieldCheck },
        { to: '/rentals', label: 'Rentals', icon: Building },
        { to: '/services', label: 'Services', icon: Wrench },
        { to: '/about', label: 'About Us', icon: HelpCircle }
      ]
    : [
        { to: '/', label: 'Home', icon: HomeIcon, end: true },
        { to: '/rentals', label: 'Rentals', icon: Building },
        { to: '/services', label: 'Services', icon: Wrench },
        { to: '/about', label: 'About', icon: ShieldCheck },
        { to: '/contact', label: 'Support', icon: HelpCircle }
      ];

  return (
    <div className="min-h-screen flex flex-col bg-[#fffdfb] text-slate-900">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-[72px] gap-3 sm:gap-5">
            {/* Brand & Location Selector */}
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 shrink-0">
              <Link
                to={brandLink}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 group shrink-0"
              >
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#c51d37] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <img
                    src="/assets/images/Logo.jpeg"
                    alt="UK RentServe logo"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 leading-none">
                    UK <span className="text-[#c51d37]">RentServe</span>
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mt-0.5">
                    North Karnataka
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50/80 hover:border-[#c51d37]/40 hover:bg-[#fff0f2]/50 transition-all text-left group"
              >
                <MapPin size={14} className="text-[#c51d37] shrink-0" />
                <div className="leading-tight">
                  <span className="block text-xs font-bold text-slate-900 group-hover:text-[#c51d37] max-w-[120px] truncate">
                    {city}
                  </span>
                </div>
                <ChevronDown size={13} className="text-slate-400" />
              </button>
            </div>

            {/* Compact Desktop Search */}
            {!isProvider && !isDriver && !isAdmin && (
              <form
                onSubmit={handleHeaderSearch}
                className="hidden lg:flex items-center flex-1 max-w-md h-10 rounded-full border border-slate-200 bg-slate-50/80 focus-within:bg-white focus-within:border-[#c51d37] focus-within:ring-2 focus-within:ring-[#c51d37]/10 transition-all overflow-hidden"
              >
                <select
                  aria-label="Search category"
                  value={searchScope}
                  onChange={(e) => setSearchScope(e.target.value)}
                  className="h-full pl-3.5 pr-2 bg-transparent border-r border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="rentals">Rentals</option>
                  <option value="services">Services</option>
                </select>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search homes, PGs, plumbers, electricians…"
                  className="flex-1 px-3 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 outline-none font-medium min-w-0"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="h-8 w-8 mr-1 rounded-full bg-[#c51d37] hover:bg-[#97142b] text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <Search size={14} />
                </button>
              </form>
            )}

            {/* Desktop Navigation Links & Account Controls */}
            <div className="hidden md:flex items-center gap-4 lg:gap-5 shrink-0">
              <nav className="flex items-center gap-4 lg:gap-5" aria-label="Main navigation">
                {primaryLinks.map(({ to, label, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `text-xs lg:text-[13px] font-bold transition-colors whitespace-nowrap ${
                        isActive ? 'text-[#c51d37]' : 'text-slate-600 hover:text-slate-900'
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>

              {user ? (
                <div ref={userMenuRef} className="relative flex items-center gap-2">
                  <Link
                    to="/messages"
                    aria-label="Messages"
                    className="relative w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-[#c51d37] transition-colors"
                  >
                    <MessageSquare size={16} />
                    {unreadMessages > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#c51d37] text-white text-[10px] font-extrabold flex items-center justify-center">
                        {unreadMessages > 9 ? '9+' : unreadMessages}
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/notifications"
                    aria-label="Notifications"
                    className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-[#c51d37] transition-colors"
                  >
                    <Bell size={16} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-slate-200 bg-white hover:border-[#c51d37]/50 transition-all"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#c51d37] text-white flex items-center justify-center text-xs font-extrabold overflow-hidden">
                      {user.profileImage?.url ? (
                        <img src={user.profileImage.url} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        (user.name?.[0] || 'U').toUpperCase()
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-800 max-w-[90px] truncate">
                      {user.name?.split(' ')[0] || 'Account'}
                    </span>
                    <ChevronDown size={13} className="text-slate-400" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl animate-soft-enter">
                      <div className="px-3.5 py-2.5 mb-1 border-b border-slate-100">
                        <div className="text-sm font-bold text-slate-900 truncate">{user.name}</div>
                        <div className="text-xs text-slate-400 truncate">
                          {user.email?.startsWith('phone_') ? `+91 ${user.phone}` : user.email}
                        </div>
                        <span className="inline-block mt-1.5 text-[10px] font-extrabold uppercase tracking-wider bg-[#fff0f2] text-[#c51d37] px-2.5 py-0.5 rounded-full">
                          {user.role || 'customer'}
                        </span>
                      </div>

                      <Link
                        to={brandLink}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <LayoutDashboard size={15} className="text-[#c51d37]" />
                        <span>Dashboard</span>
                      </Link>

                      {['customer', 'owner', 'admin'].includes(role || 'customer') && (
                        <>
                          <Link
                            to="/my-bookings"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Calendar size={15} className="text-[#c51d37]" />
                            <span>My Bookings</span>
                          </Link>
                          <Link
                            to="/enquiries"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <MessageSquare size={15} className="text-[#c51d37]" />
                            <span>Enquiries</span>
                          </Link>
                        </>
                      )}

                      {isOwner && (
                        <Link
                          to="/add-property"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Building size={15} className="text-[#c51d37]" />
                          <span>List New Property</span>
                        </Link>
                      )}

                      {isProvider && (
                        <Link
                          to="/add-service"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Wrench size={15} className="text-[#c51d37]" />
                          <span>Publish Service</span>
                        </Link>
                      )}

                      <Link
                        to="/messages"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquare size={15} className="text-[#c51d37]" />
                          <span>Messages</span>
                        </span>
                        {unreadMessages > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#c51d37] text-white text-[10px] font-bold">
                            {unreadMessages}
                          </span>
                        )}
                      </Link>

                      <Link
                        to="/notifications"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Bell size={15} className="text-[#c51d37]" />
                        <span>Notifications</span>
                      </Link>

                      <button
                        type="button"
                        onClick={logout}
                        className="mt-1 w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#c51d37] hover:bg-rose-50 border-t border-slate-100"
                      >
                        <LogOut size={15} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/login"
                    className="text-xs lg:text-[13px] font-bold text-slate-700 hover:text-[#c51d37] px-3 py-2 transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#c51d37] hover:bg-[#97142b] text-white text-xs font-bold shadow-sm transition-all"
                  >
                    Get started
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Controls */}
            <div className="flex md:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-800 max-w-[115px]"
              >
                <MapPin size={12} className="text-[#c51d37] shrink-0" />
                <span className="truncate">{city}</span>
              </button>

              {user && (
                <>
                  <Link
                    to="/messages"
                    onClick={() => setMenuOpen(false)}
                    className="relative w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600"
                  >
                    <MessageSquare size={16} />
                    {unreadMessages > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#c51d37] text-white text-[10px] font-extrabold flex items-center justify-center">
                        {unreadMessages > 9 ? '9+' : unreadMessages}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/notifications"
                    aria-label="Notifications"
                    className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600"
                  >
                    <Bell size={16} />
                  </Link>
                </>
              )}

              <button
                type="button"
                aria-expanded={menuOpen}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                onClick={() => setMenuOpen((v) => !v)}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-700"
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Slide-down Drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 shadow-xl space-y-2 animate-soft-enter">
            {primaryLinks.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold ${
                    isActive ? 'bg-[#fff0f2] text-[#c51d37]' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}

            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to={brandLink}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 bg-slate-50"
                  >
                    <LayoutDashboard size={17} className="text-[#c51d37]" />
                    <span>My Dashboard ({user.name?.split(' ')[0]})</span>
                  </Link>
                  {['customer', 'owner', 'admin'].includes(role || 'customer') && (
                    <Link
                      to="/my-bookings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700"
                    >
                      <Calendar size={17} className="text-[#c51d37]" />
                      <span>My Bookings</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#c51d37] text-left"
                  >
                    <LogOut size={17} />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="text-center py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="text-center py-2.5 rounded-xl bg-[#c51d37] text-white text-sm font-bold"
                  >
                    Join Now
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 md:pb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
            <div className="sm:col-span-2 lg:col-span-2">
              <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#c51d37] flex items-center justify-center">
                  <img
                    src="/assets/images/Logo.jpeg"
                    alt="UK RentServe"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <div>
                  <span className="text-xl font-extrabold text-white tracking-tight block leading-none">
                    UK <span className="text-rose-400">RentServe</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    North Karnataka
                  </span>
                </div>
              </Link>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm mb-3">
                Your trusted local platform for rental properties, professional services and transportation across North Karnataka.
              </p>
              <p className="text-xs font-bold text-rose-300 mb-4">
                ನಿಮ್ಮ ಊರು, ನಿಮ್ಮ ಸೇವೆ · Built for Uttara Karnataka
              </p>
              <div className="text-xs text-slate-400 space-y-1.5">
                <div className="flex items-center gap-2">
                  <MapPin size={13} className="text-rose-400 shrink-0" />
                  <span>Navanagar / Sector 10, Bagalkot, Karnataka – 587102</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-emerald-400 shrink-0" />
                  <a href="mailto:grievance@nukrentserve.com" className="hover:text-white underline">
                    grievance@nukrentserve.com
                  </a>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4">
                Marketplace
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/rentals" className="hover:text-white transition-colors">Rentals, PGs &amp; Shops</Link></li>
                <li><Link to="/services" className="hover:text-white transition-colors">Local Trades &amp; Services</Link></li>
                <li><Link to="/download-app" className="hover:text-white transition-colors">Transport (Mobile App)</Link></li>
                <li><Link to="/about" className="hover:text-white transition-colors">About UK RentServe</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">Help Desk &amp; Support</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4">
                Join &amp; Sign In
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/register/customer" className="hover:text-white transition-colors">Customer Registration</Link></li>
                <li><Link to="/register/owner" className="hover:text-white transition-colors">Property Owner Onboarding</Link></li>
                <li><Link to="/register/provider" className="hover:text-white transition-colors">Service Provider Application</Link></li>
                <li><Link to="/register/driver" className="hover:text-white transition-colors">Driver &amp; Fleet Onboarding</Link></li>
                <li><Link to="/register/student" className="hover:text-white transition-colors">Student Partner Registration</Link></li>
                <li><Link to="/provider/login" className="text-rose-300 hover:text-white transition-colors">Provider / Driver Sign In</Link></li>
                <li><Link to="/admin/login" className="text-rose-400 font-semibold hover:text-white transition-colors">Administrator Portal</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4">
                Legal &amp; DPDP
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
                <li><Link to="/refund" className="hover:text-white transition-colors">Refund &amp; Cancellation</Link></li>
                <li><Link to="/cookies" className="hover:text-white transition-colors">Cookie Policy</Link></li>
                <li>
                  <button
                    type="button"
                    onClick={openCookiePreferences}
                    className="hover:text-white transition-colors text-left font-medium text-sky-300"
                  >
                    Cookie Preferences
                  </button>
                </li>
                <li>
                  <Link to="/delete-account" className="text-rose-400 font-semibold hover:text-rose-300 transition-colors">
                    Delete Account / Data
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
            <span>
              © {new Date().getFullYear()} UK RentServe (NUK RentServe). Compliant with DPDP Act, 2023 &amp; IT Act, 2000.
            </span>
            <span>Role-Based Access Enforced · North Karnataka</span>
          </div>
        </div>
      </footer>

      <MobileBottomNav user={user} />

      <LocationSelectorModal
        isOpen={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        currentCity={city}
        onSelectCity={handleSelectCity}
      />
    </div>
  );
}
