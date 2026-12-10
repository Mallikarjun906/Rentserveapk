import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext.jsx';
import { LocationProvider } from './context/LocationContext.jsx';
import { FavouritesProvider } from './context/FavouritesContext.jsx';
import Layout from './components/Layout.jsx';
import RequireAuth, { PublicPage } from './components/RequireAuth.jsx';
import CookieBanner from './components/CookieBanner.jsx';
import { MotionProvider, PageTransition } from './components/MotionPrimitives.jsx';
import { SpinnerOverlay } from './components/ui.jsx';
import { readUser } from './services/api';

// Keep Landing / Home eager for immediate LCP
import Home from './pages/Home.jsx';

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((m) => ({ default: m[exportName] })));

// Public Routes (Code-split)
const About = lazy(() => import('./pages/About.jsx'));
const DownloadApp = lazy(() => import('./pages/DownloadApp.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Rentals = lazy(() => import('./pages/Rentals.jsx'));
const RentalDetail = lazy(() => import('./pages/RentalDetail.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail.jsx'));
const ProviderProfile = lazy(() => import('./pages/ProviderProfile.jsx'));
const Transport = lazy(() => import('./pages/Transport.jsx'));

// Legal & Compliance Routes
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.jsx'));
const TermsOfService = lazy(() => import('./pages/TermsOfService.jsx'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy.jsx'));
const CookiePolicy = lazy(() => import('./pages/CookiePolicy.jsx'));
const DeleteAccount = lazy(() => import('./pages/DeleteAccount.jsx'));

// Auth & Registration Routes
const Login = lazyNamed(() => import('./pages/Auth.jsx'), 'Login');
const ProviderLogin = lazyNamed(() => import('./pages/Auth.jsx'), 'ProviderLogin');
const DriverLogin = lazyNamed(() => import('./pages/Auth.jsx'), 'DriverLogin');
const StudentLogin = lazyNamed(() => import('./pages/Auth.jsx'), 'StudentLogin');
const AdminLogin = lazyNamed(() => import('./pages/Auth.jsx'), 'AdminLogin');
const ForgotPassword = lazyNamed(() => import('./pages/Auth.jsx'), 'ForgotPassword');

const RegisterHub = lazyNamed(() => import('./pages/Registration.jsx'), 'RegisterHub');
const CustomerRegister = lazyNamed(() => import('./pages/Registration.jsx'), 'CustomerRegister');
const ProviderRegister = lazyNamed(() => import('./pages/Registration.jsx'), 'ProviderRegister');
const DriverRegister = lazyNamed(() => import('./pages/Registration.jsx'), 'DriverRegister');
const StudentRegister = lazyNamed(() => import('./pages/Registration.jsx'), 'StudentRegister');
const OwnerRegister = lazyNamed(() => import('./pages/Registration.jsx'), 'OwnerRegister');

// Protected Dashboards & Action Routes
const Dashboard = lazyNamed(() => import('./pages/Account.jsx'), 'Dashboard');
const Enquiries = lazyNamed(() => import('./pages/Account.jsx'), 'Enquiries');
const MyBookings = lazy(() => import('./pages/MyBookings.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const AddProperty = lazy(() => import('./pages/AddProperty.jsx'));
const AddService = lazy(() => import('./pages/AddService.jsx'));
const ProviderDashboard = lazy(() => import('./pages/ProviderDashboard.jsx'));
const ProviderContactSupport = lazy(() => import('./pages/ProviderContactSupport.jsx'));
const DriverDashboard = lazy(() => import('./pages/DriverDashboard.jsx'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard.jsx'));
const OwnerDashboard = lazy(() => import('./pages/OwnerDashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));

const ROUTE_SEO = [
  {
    match: (p) => p === '/',
    title: 'UK RentServe — Rentals & Local Services Across North Karnataka',
    description:
      'Find rental houses, rooms, PGs and commercial spaces, and connect with trusted electricians, plumbers, carpenters and local professionals across North Karnataka.',
  },
  {
    match: (p) => p.startsWith('/rentals'),
    title: 'Rental Properties in North Karnataka | UK RentServe',
    description:
      'Explore houses, apartments, single rooms, PGs, shops, and commercial properties directly from owners across Bagalkot, Hubballi-Dharwad, Belagavi and Vijayapura.',
  },
  {
    match: (p) => p.startsWith('/services') || p.startsWith('/providers'),
    title: 'Local Services & Verified Technicians | UK RentServe',
    description:
      'Hire admin-reviewed electricians, plumbers, carpenters, painters, AC technicians and home maintenance specialists across North Karnataka.',
  },
  {
    match: (p) => p.startsWith('/cookies'),
    title: 'Cookie Policy | UK RentServe',
    description: 'How UK RentServe uses essential browser storage, consent preferences and privacy safeguards.',
  },
  {
    match: (p) => p.startsWith('/privacy'),
    title: 'Privacy Policy | UK RentServe',
    description: 'UK RentServe Privacy Policy and DPDP Act 2023 data protection practices.',
  },
  {
    match: (p) => p.startsWith('/terms'),
    title: 'Terms & Conditions | UK RentServe',
    description: 'Terms and conditions for customers, property owners, service providers and drivers on UK RentServe.',
  },
  {
    match: (p) => p.startsWith('/about'),
    title: 'About UK RentServe | Local North Karnataka Marketplace',
    description: 'Learn how UK RentServe serves households, property owners, technicians and drivers across Uttara Karnataka.',
  },
  {
    match: (p) => p.startsWith('/contact') || p.startsWith('/support'),
    title: 'Support & Contact Us | UK RentServe',
    description: 'Get help with bookings, verification or listings on UK RentServe.',
  },
  {
    match: (p) => p.startsWith('/download-app') || p.startsWith('/transport') || p.startsWith('/rides'),
    title: 'Mobile App & Driver Onboarding | UK RentServe',
    description: 'Download the UK RentServe mobile app for local transport bookings or register as a driver online.',
  },
];

const PRIVATE_PREFIXES = [
  '/admin',
  '/dashboard',
  '/profile',
  '/owner/dashboard',
  '/provider/dashboard',
  '/provider/contact-support',
  '/driver/dashboard',
  '/student/dashboard',
  '/messages',
  '/notifications',
  '/my-bookings',
  '/enquiries',
  '/add-property',
  '/add-service',
];

function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const metaMatch = ROUTE_SEO.find((entry) => entry.match(pathname));
    document.title = metaMatch?.title || 'UK RentServe — North Karnataka Rentals & Services';

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl && metaMatch?.description) {
      descEl.setAttribute('content', metaMatch.description);
    }

    const isPrivate = PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
    let robotsEl = document.querySelector('meta[name="robots"]');
    if (!robotsEl) {
      robotsEl = document.createElement('meta');
      robotsEl.setAttribute('name', 'robots');
      document.head.appendChild(robotsEl);
    }
    robotsEl.setAttribute('content', isPrivate ? 'noindex, nofollow' : 'index, follow');

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl && typeof window !== 'undefined') {
      canonicalEl.setAttribute('href', `${window.location.origin}${pathname}`);
    }
  }, [pathname]);

  return null;
}

function RoleDashboard() {
  const user = readUser();
  if (user?.role === 'provider') return <Navigate to="/provider/dashboard" replace />;
  if (user?.role === 'driver') return <Navigate to="/driver/dashboard" replace />;
  if (user?.role === 'student') return <Navigate to="/student/dashboard" replace />;
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'owner') return <Navigate to="/owner/dashboard" replace />;
  return <Dashboard />;
}

function RouteContent() {
  const { pathname } = useLocation();
  return (
    <PageTransition routeKey={pathname}>
      <Suspense fallback={<SpinnerOverlay label="Loading page…" />}>
        <Routes>
                {/* Public Browsing Routes */}
                <Route path="/" element={<PublicPage><Home /></PublicPage>} />
                <Route path="/about" element={<PublicPage><About /></PublicPage>} />
                <Route path="/download-app" element={<PublicPage><DownloadApp /></PublicPage>} />
                <Route path="/contact" element={<PublicPage><Contact /></PublicPage>} />
                <Route path="/support" element={<PublicPage><Contact /></PublicPage>} />

                <Route path="/rentals" element={<PublicPage><Rentals /></PublicPage>} />
                <Route path="/rentals/:id" element={<PublicPage><RentalDetail /></PublicPage>} />

                <Route path="/services" element={<PublicPage><Services /></PublicPage>} />
                <Route path="/services/:id" element={<PublicPage><ServiceDetail /></PublicPage>} />
                <Route path="/providers/:id" element={<PublicPage><ProviderProfile /></PublicPage>} />

                <Route path="/transport" element={<PublicPage><Transport /></PublicPage>} />
                <Route path="/rides" element={<PublicPage><Transport /></PublicPage>} />
                <Route path="/transport/:id" element={<PublicPage><Transport /></PublicPage>} />

                {/* Legal & Compliance Routes */}
                <Route path="/privacy" element={<PublicPage><PrivacyPolicy /></PublicPage>} />
                <Route path="/terms" element={<PublicPage><TermsOfService /></PublicPage>} />
                <Route path="/refund" element={<PublicPage><RefundPolicy /></PublicPage>} />
                <Route path="/cookies" element={<PublicPage><CookiePolicy /></PublicPage>} />
                <Route path="/delete-account" element={<PublicPage><DeleteAccount /></PublicPage>} />

                {/* 1. Distinct Role Registration Routes */}
                <Route path="/register" element={<PublicPage><RegisterHub /></PublicPage>} />
                <Route path="/register/customer" element={<PublicPage><CustomerRegister /></PublicPage>} />
                <Route path="/register/provider" element={<PublicPage><ProviderRegister /></PublicPage>} />
                <Route path="/provider/register" element={<PublicPage><ProviderRegister /></PublicPage>} />
                <Route path="/apply-provider" element={<PublicPage><ProviderRegister /></PublicPage>} />
                <Route path="/register/driver" element={<PublicPage><DriverRegister /></PublicPage>} />
                <Route path="/register/student" element={<PublicPage><StudentRegister /></PublicPage>} />
                <Route path="/register/owner" element={<PublicPage><OwnerRegister /></PublicPage>} />

                {/* 2. Distinct Role Login Routes */}
                <Route path="/login" element={<PublicPage><Login /></PublicPage>} />
                <Route path="/auth" element={<Navigate to="/login" replace />} />
                <Route path="/provider/login" element={<PublicPage><ProviderLogin /></PublicPage>} />
                <Route path="/driver/login" element={<PublicPage><DriverLogin /></PublicPage>} />
                <Route path="/student/login" element={<PublicPage><StudentLogin /></PublicPage>} />
                <Route path="/admin/login" element={<PublicPage><AdminLogin /></PublicPage>} />
                <Route path="/forgot-password" element={<PublicPage><ForgotPassword /></PublicPage>} />

                {/* 3. Role-Protected Dashboards & Actions */}
                <Route path="/dashboard" element={<RequireAuth><RoleDashboard /></RequireAuth>} />
                <Route path="/profile" element={<RequireAuth><RoleDashboard /></RequireAuth>} />
                <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
                <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
                <Route path="/messages/:threadId" element={<RequireAuth><Messages /></RequireAuth>} />
                <Route path="/my-bookings" element={<RequireAuth roles={['customer', 'owner', 'provider', 'admin']}><MyBookings /></RequireAuth>} />
                <Route path="/my-rides" element={<RequireAuth><Transport /></RequireAuth>} />

                <Route
                  path="/add-property"
                  element={<RequireAuth roles={['owner', 'student', 'admin']}><AddProperty /></RequireAuth>}
                />
                <Route
                  path="/add-service"
                  element={<RequireAuth roles={['provider', 'admin']}><AddService /></RequireAuth>}
                />

                <Route
                  path="/provider/dashboard"
                  element={<RequireAuth roles={['provider', 'admin']}><ProviderDashboard /></RequireAuth>}
                />
                <Route
                  path="/provider/contact-support"
                  element={<RequireAuth roles={['provider', 'admin']}><ProviderContactSupport /></RequireAuth>}
                />
                <Route
                  path="/driver/dashboard"
                  element={<RequireAuth roles={['driver', 'admin']}><DriverDashboard /></RequireAuth>}
                />
                <Route
                  path="/student/dashboard"
                  element={<RequireAuth roles={['student', 'admin']}><StudentDashboard /></RequireAuth>}
                />
                <Route
                  path="/owner/dashboard"
                  element={<RequireAuth roles={['owner', 'admin']}><OwnerDashboard /></RequireAuth>}
                />
                <Route
                  path="/enquiries"
                  element={<RequireAuth roles={['customer', 'owner', 'admin']}><Enquiries /></RequireAuth>}
                />
                <Route
                  path="/admin"
                  element={<RequireAuth roles={['admin']}><AdminDashboard /></RequireAuth>}
                />

                {/* Catch-all */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
    </PageTransition>
  );
}

export default function App() {
  return (
    <MotionProvider>
      <ToastProvider>
        <LocationProvider>
          <FavouritesProvider>
            <SeoManager />
            <Layout>
              <RouteContent />
              <CookieBanner />
            </Layout>
          </FavouritesProvider>
        </LocationProvider>
      </ToastProvider>
    </MotionProvider>
  );
}
