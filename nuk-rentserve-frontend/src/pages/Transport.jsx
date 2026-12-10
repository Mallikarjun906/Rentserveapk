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
    <div className="min-h-screen bg-[#F8FAFC] py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-7 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-xl bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center mx-auto mb-4">
            <Smartphone size={28} />
          </div>

          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#C8102E] mb-2">
            MOBILE APP EXCLUSIVE
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight mb-3">
            UK RentServe Transport Services
          </h1>

          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed mb-6">
            To access UK RentServe transport services, please download our mobile application.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            {hasExternalDownload ? (
              <a
                href={CONFIGURED_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold transition-colors"
              >
                <Download size={16} />
                Download App
              </a>
            ) : (
              <Link
                to="/download-app"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold transition-colors"
              >
                <Download size={16} />
                Download App
              </Link>
            )}

            <Link
              to="/rentals"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] hover:bg-slate-100 text-[#111827] text-sm font-semibold transition-colors"
            >
              Browse Rentals &amp; Services
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="pt-6 border-t border-[#E5E7EB] text-left bg-[#F8FAFC] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center text-[#C8102E] shrink-0">
                <Truck size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#111827] m-0">
                  Driver Registration &amp; Verification
                </h2>
                <p className="text-xs text-[#64748B] mt-1 mb-0">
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
