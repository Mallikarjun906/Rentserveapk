import { Link } from 'react-router-dom';
import {
  ShieldCheck, MapPin, Building2, Wrench, Smartphone,
  CheckCircle2, Users, ArrowRight, Mail
} from 'lucide-react';
import { NORTH_KARNATAKA_CITIES } from '../data/northKarnatakaData';

export default function About() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <section className="bg-white border-b border-[#E5E7EB] py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#C8102E] mb-2">
            ABOUT UK RENTSERVE · ನಮ್ಮ ಬಗ್ಗೆ
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight mb-3">
            Built for North Karnataka&apos;s <span className="text-[#C8102E]">homes, trades &amp; drivers.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#64748B] max-w-3xl leading-relaxed">
            UK RentServe (NUK RentServe) is a community technology platform headquartered in Bagalkot, Karnataka.
            We connect tenants directly with property owners and student listing partners, match households with
            verified skilled technicians, and empower independent local drivers through our mobile platform.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
            <div className="w-10 h-10 rounded-lg bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center mb-4">
              <Building2 size={20} />
            </div>
            <h2 className="text-base font-bold text-[#111827] mb-2">Direct Owner Rentals</h2>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              Browse houses, rooms, PGs, hostels, and shops directly from owners with transparent
              rent, deposit terms, and direct in-app chat.
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
              <Wrench size={20} />
            </div>
            <h2 className="text-base font-bold text-[#111827] mb-2">Verified Service Trades</h2>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              Electricians, plumbers, carpenters, painters, cleaning teams, and appliance technicians undergo
              identity document review before going live.
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
            <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] flex items-center justify-center mb-4">
              <Smartphone size={20} />
            </div>
            <h2 className="text-base font-bold text-[#111827] mb-2">Mobile Transport &amp; Driver Network</h2>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              Drivers can register and submit documents right here on the web. Customer ride and goods-van booking
              is dedicated exclusively to the UK RentServe mobile application.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#C8102E] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck size={16} />
            <span>Our Commitments &amp; Governance</span>
          </div>
          <h2 className="text-xl font-bold text-[#111827]">Privacy First · Transparent Marketplace</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[
              'Direct peer-to-peer agreements between residents, owners, providers, and drivers.',
              'Private identity documents (Aadhaar, Driving Licence, RC) stored behind access controls for admin verification only.',
              'Phone numbers and exact live coordinates protected by role-based access rules.',
              "Aligned with India's Digital Personal Data Protection Act (DPDP Act, 2023) including self-service account deletion."
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#64748B]">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#C8102E] text-xs font-bold uppercase tracking-wider mb-2">
            <MapPin size={15} />
            <span>Service Footprint</span>
          </div>
          <h2 className="text-xl font-bold text-[#111827] mb-3">
            Serving Cities &amp; Taluks Across North Karnataka
          </h2>
          <div className="flex flex-wrap gap-2">
            {NORTH_KARNATAKA_CITIES.map((c) => (
              <Link
                key={c.name}
                to={`/rentals?location=${encodeURIComponent(c.name)}`}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:border-[#C8102E] hover:text-[#C8102E] transition-colors"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-[#111827] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 text-[#F4B400] text-xs font-semibold uppercase tracking-wider mb-1">
              <Users size={14} />
              <span>Support &amp; Office</span>
            </div>
            <h2 className="text-xl font-bold text-white mb-1">Navanagar / Sector 10, Bagalkot – 587102</h2>
            <p className="text-xs sm:text-sm text-slate-300 inline-flex items-center gap-1.5 m-0">
              <Mail size={14} className="text-[#F4B400]" />
              <a href="mailto:grievance@nukrentserve.com" className="underline hover:text-white">
                grievance@nukrentserve.com
              </a>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Contact Support <ArrowRight size={15} />
            </Link>
            <Link
              to="/register/driver"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold border border-slate-700 transition-colors"
            >
              Driver Onboarding
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
