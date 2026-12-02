import { Link } from 'react-router-dom';
import { Smartphone, Download, ShieldCheck, CheckCircle2, Truck, MapPin, ArrowRight } from 'lucide-react';

const CONFIGURED_DOWNLOAD_URL = (import.meta.env.VITE_APP_DOWNLOAD_URL || '').trim();
const hasExternalDownload =
  /^https?:\/\//i.test(CONFIGURED_DOWNLOAD_URL) &&
  !CONFIGURED_DOWNLOAD_URL.includes('/download-app');

export default function DownloadApp() {
  return (
    <div className="min-h-screen bg-[#fffdfb] pb-16">
      <section className="bg-gradient-to-br from-[#26161b] via-[#3a1923] to-[#69182c] text-white py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] bg-white/10 text-rose-200 px-3 py-1 rounded-full mb-4">
              <Smartphone size={14} />
              UK RentServe Mobile Application
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">
              Transport Services Live Exclusively on Our Mobile App
            </h1>
            <p className="text-sm sm:text-base text-rose-100/90 leading-relaxed max-w-2xl mb-6">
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
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#c51d37] text-sm font-extrabold hover:bg-rose-50 transition-colors shadow-lg"
                >
                  <Download size={17} />
                  Download App (Android)
                </a>
              ) : (
                <Link
                  to="/contact?topic=app-download"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#c51d37] text-sm font-extrabold hover:bg-rose-50 transition-colors shadow-lg"
                >
                  <Download size={17} />
                  Request Android APK Download Link
                </Link>
              )}

              <Link
                to="/register/driver"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-bold transition-colors"
              >
                Register as a Driver
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 text-center max-w-xs w-full">
              <img
                src="/assets/images/Logo.jpeg"
                alt="UK RentServe Android App"
                className="w-20 h-20 rounded-2xl mx-auto object-cover shadow-xl mb-4"
              />
              <h2 className="text-lg font-extrabold text-white m-0">NUK RentServe Mobile</h2>
              <p className="text-xs text-rose-200 mt-1.5 mb-3">
                Android Package: <code>com.nukrentserve.app</code>
              </p>
              <span className="inline-block text-[11px] font-bold bg-emerald-500/20 text-emerald-200 px-3 py-1 rounded-full">
                Synced with rentserveapk.onrender.com
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <Truck size={22} className="text-[#c51d37] mb-3" />
          <h3 className="font-bold text-slate-900 text-base mb-1.5">Auto, Cab &amp; Goods Van</h3>
          <p className="text-xs sm:text-sm text-slate-600 m-0">
            Request instant local rides or scheduled goods vehicles across North Karnataka cities and taluks.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <MapPin size={22} className="text-[#c51d37] mb-3" />
          <h3 className="font-bold text-slate-900 text-base mb-1.5">Live GPS &amp; In-App Chat</h3>
          <p className="text-xs sm:text-sm text-slate-600 m-0">
            Follow your assigned driver in real time on the map and coordinate pickup details privately.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <ShieldCheck size={22} className="text-emerald-600 mb-3" />
          <h3 className="font-bold text-slate-900 text-base mb-1.5">Same Account Across Web &amp; App</h3>
          <p className="text-xs sm:text-sm text-slate-600 m-0">
            Use your existing UK RentServe login credentials across both the website (rentals &amp; services) and mobile app.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={18} className="text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-900">
              <b>Are you a transport driver?</b> You can complete driver onboarding, upload your Driving Licence &amp;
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
