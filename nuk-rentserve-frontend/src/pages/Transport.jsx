import { Link } from 'react-router-dom';
import { Smartphone, Download, ShieldCheck, ArrowRight, Truck } from 'lucide-react';
import { readUser } from '../services/api';

const CONFIGURED_DOWNLOAD_URL = (import.meta.env.VITE_APP_DOWNLOAD_URL || '').trim();
const hasExternalDownload =
  /^https?:\/\//i.test(CONFIGURED_DOWNLOAD_URL) &&
  !CONFIGURED_DOWNLOAD_URL.includes('/download-app');

export default function Transport() {
  const user = readUser();

  return (
    <div className="min-h-screen bg-[#fffdfb] py-14 sm:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 shadow-xl text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#fff0f2] text-[#c51d37] flex items-center justify-center mx-auto mb-5">
            <Smartphone size={32} />
          </div>

          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.14em] bg-[#fff0f2] text-[#c51d37] px-3 py-1 rounded-full mb-3">
            MOBILE APP EXCLUSIVE
          </span>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            UK RentServe Transport Services
          </h1>

          <p className="text-base sm:text-lg font-semibold text-slate-700 leading-relaxed mb-7">
            To access UK RentServe transport services, please download our mobile application.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            {hasExternalDownload ? (
              <a
                href={CONFIGURED_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-sm font-extrabold shadow-md transition-colors"
              >
                <Download size={17} />
                Download App
              </a>
            ) : (
              <Link
                to="/download-app"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white text-sm font-extrabold shadow-md transition-colors"
              >
                <Download size={17} />
                Download App
              </Link>
            )}

            <Link
              to="/rentals"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold transition-colors"
            >
              Browse Rentals &amp; Services
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="pt-6 border-t border-slate-100 text-left bg-slate-50 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#c51d37] shrink-0">
                <Truck size={18} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 m-0">
                  Driver Registration &amp; Verification
                </h2>
                <p className="text-xs text-slate-600 mt-1 mb-0">
                  Auto, passenger car, and goods-van drivers can register, upload licence/RC documents, and
                  check admin approval status online.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {user?.role === 'driver' ? (
                <Link to="/driver/dashboard" className="btn btn-small">
                  <ShieldCheck size={14} style={{ marginRight: '5px' }} /> Driver Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register/driver" className="btn btn-small">
                    Register as Driver
                  </Link>
                  <Link to="/driver/login" className="btn btn-small btn-outline">
                    Driver Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
