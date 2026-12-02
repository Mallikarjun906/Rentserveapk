import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext.jsx';
import { LocationProvider } from './context/LocationContext.jsx';
import { FavouritesProvider } from './context/FavouritesContext.jsx';
import Layout from './components/Layout.jsx';
import RequireAuth, { PublicPage } from './components/RequireAuth.jsx';
import CookieBanner from './components/CookieBanner.jsx';

import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import DownloadApp from './pages/DownloadApp.jsx';
import Rentals from './pages/Rentals.jsx';
import RentalDetail from './pages/RentalDetail.jsx';
import Services from './pages/Services.jsx';
import ServiceDetail from './pages/ServiceDetail.jsx';
import ProviderProfile from './pages/ProviderProfile.jsx';
import Transport from './pages/Transport.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Notifications from './pages/Notifications.jsx';
import Messages from './pages/Messages.jsx';
import AddProperty from './pages/AddProperty.jsx';
import AddService from './pages/AddService.jsx';

import {
  Login,
  ProviderLogin,
  DriverLogin,
  StudentLogin,
  AdminLogin,
  ForgotPassword
} from './pages/Auth.jsx';
import {
  RegisterHub,
  CustomerRegister,
  ProviderRegister,
  DriverRegister,
  StudentRegister,
  OwnerRegister
} from './pages/Registration.jsx';
import { Dashboard, Enquiries } from './pages/Account.jsx';
import Contact from './pages/Contact.jsx';
import ProviderDashboard from './pages/ProviderDashboard.jsx';
import ProviderContactSupport from './pages/ProviderContactSupport.jsx';
import DriverDashboard from './pages/DriverDashboard.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import OwnerDashboard from './pages/OwnerDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import PrivacyPolicy from './pages/PrivacyPolicy.jsx';
import TermsOfService from './pages/TermsOfService.jsx';
import RefundPolicy from './pages/RefundPolicy.jsx';
import CookiePolicy from './pages/CookiePolicy.jsx';
import DeleteAccount from './pages/DeleteAccount.jsx';
import { readUser } from './services/api';

function RoleDashboard() {
  const user = readUser();
  if (user?.role === 'provider') return <Navigate to="/provider/dashboard" replace />;
  if (user?.role === 'driver') return <Navigate to="/driver/dashboard" replace />;
  if (user?.role === 'student') return <Navigate to="/student/dashboard" replace />;
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'owner') return <Navigate to="/owner/dashboard" replace />;
  return <Dashboard />;
}

export default function App() {
  return (
    <ToastProvider>
      <LocationProvider>
        <FavouritesProvider>
          <Layout>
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
          <CookieBanner />
          </Layout>
        </FavouritesProvider>
      </LocationProvider>
    </ToastProvider>
  );
}
