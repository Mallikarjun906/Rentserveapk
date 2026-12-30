import { Link } from 'react-router-dom';
import { Smartphone, Download, ShieldCheck, CheckCircle2, Truck, MapPin, ArrowRight } from 'lucide-react';

const CONFIGURED_DOWNLOAD_URL = (import.meta.env.VITE_APP_DOWNLOAD_URL || '').trim();
const hasExternalDownload =
  /^https?:\/\//i.test(CONFIGURED_DOWNLOAD_URL) &&
  !CONFIGURED_DOWNLOAD_URL.includes('/download-app');

export default function DownloadApp() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <section className="bg-[#111827] text-white py-12 sm:py-16 border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F4B400] mb-3">
              <Smartphone size={14} />
              UK RentServe Mobile Application
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
              Transport Services Live Exclusively on Our Mobile App
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mb-6">
              To access UK RentServe transport services, please download our mobile application. Book auto
              rickshaws, city cabs, car rentals, and goods vans with real-time GPS driver tracking right from
              your phone.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {hasExternalDownload ? (
                <a
                  href={CONFIGURED_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold transition-colors"
                >
                  <Download size={16} />
                  Download App (Android)
                </a>
              ) : (
                <Link
                  to="/contact?topic=app-download"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold transition-colors"
                >
                  <Download size={16} />
                  Request Android APK Download Link
                </Link>
              )}

              <Link
                to="/register/driver"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-sm font-semibold transition-colors"
              >
                Register as a Driver
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-6 text-center max-w-xs w-full">
              <img
                src="/assets/images/Logo.jpeg"
                alt="UK RentServe Android App"
                width={64}
                height={64}
                loading="lazy"
                className="w-16 h-16 rounded-xl mx-auto object-cover mb-3"
              />
              <h2 className="text-base font-bold text-white m-0">NUK RentServe Mobile</h2>
              <p className="text-xs text-slate-300 mt-1.5 mb-0">
                Android Package: <code>com.nukrentserve.app</code>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <Truck size={20} className="text-[#C8102E] mb-3" />
          <h2 className="font-semibold text-[#111827] text-base mb-1.5">Auto, Cab &amp; Goods Van</h2>
          <p className="text-xs sm:text-sm text-[#4B5563] m-0">
            Request local rides or scheduled goods vehicles across North Karnataka cities and taluks.
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <MapPin size={20} className="text-[#C8102E] mb-3" />
          <h2 className="font-semibold text-[#111827] text-base mb-1.5">Live GPS &amp; In-App Chat</h2>
          <p className="text-xs sm:text-sm text-[#4B5563] m-0">
            Follow your assigned driver in real time on the map and coordinate pickup details privately.
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <ShieldCheck size={20} className="text-emerald-600 mb-3" />
          <h2 className="font-semibold text-[#111827] text-base mb-1.5">Same Account Across Web &amp; App</h2>
          <p className="text-xs sm:text-sm text-[#4B5563] m-0">
            Use your existing UK RentServe login credentials across both the website and mobile app.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#4B5563]">
              <b className="text-[#111827]">Are you a transport driver?</b> You can complete driver onboarding, upload your Driving Licence &amp;
              Vehicle RC, track admin approval, and manage your duty status directly on the website.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/register/driver" className="btn btn-small">
              Register as Driver
            </Link>
            <Link to="/driver/login" className="btn btn-small btn-outline">
              Driver Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
