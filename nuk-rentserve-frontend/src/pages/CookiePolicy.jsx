import { useState } from 'react';
import { Link } from 'react-router-dom';
import { openCookiePreferences, readCookieConsent } from '../components/CookieBanner';

export default function CookiePolicy() {
  const [consent] = useState(() => readCookieConsent());

  return (
    <div className="min-h-screen bg-[#FFFAF5] py-10 sm:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="inline-block px-3 py-1 rounded bg-[#FDF2F4] text-[#C8102E] text-xs font-bold uppercase tracking-wider">
            Cookie &amp; Browser Storage Policy
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111827] mt-3 mb-2 tracking-tight">
            Cookie Policy — UK RentServe
          </h1>
          <p className="text-sm text-[#4B5563]">
            Effective Date: 1 May 2025 · Last Updated: 10 December 2026
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 shadow-card space-y-7 text-[15px] leading-relaxed text-[#374151]">
          <section>
            <h2 className="text-xl font-bold text-[#111827] mb-2">1. What Are Cookies and Browser Storage?</h2>
            <p>
              Cookies, browser <code>sessionStorage</code>, and <code>localStorage</code> are small data records saved on
              your device by your browser when you visit UK RentServe. They keep authentication sessions working securely
              and remember choices you explicitly make.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#111827] mb-2">2. Why UK RentServe Uses Browser Storage</h2>
            <p className="mb-3">
              UK RentServe uses a privacy-minimal storage model instead of invasive advertising trackers. Currently, we rely
              solely on browser storage for essential session authentication and optional user interface preferences:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left border-collapse text-sm border border-[#E5E7EB] rounded-lg overflow-hidden">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E5E7EB] text-[#111827]">
                    <th className="p-3 font-bold">Storage Key</th>
                    <th className="p-3 font-bold">Category</th>
                    <th className="p-3 font-bold">Retention</th>
                    <th className="p-3 font-bold">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  <tr>
                    <td className="p-3"><code>nuk_access_token</code> / <code>nuk_refresh_token</code></td>
                    <td className="p-3 font-medium">Strictly Essential</td>
                    <td className="p-3">Browser session (cleared on tab close or logout)</td>
                    <td className="p-3">Authenticates signed-in API requests and refreshes active user sessions.</td>
                  </tr>
                  <tr>
                    <td className="p-3"><code>nuk_user</code></td>
                    <td className="p-3 font-medium">Strictly Essential</td>
                    <td className="p-3">Browser session (cleared on logout)</td>
                    <td className="p-3">Stores role and account metadata needed to route to your dashboard.</td>
                  </tr>
                  <tr>
                    <td className="p-3"><code>nuk_cookie_consent</code></td>
                    <td className="p-3 font-medium">Essential Preference</td>
                    <td className="p-3">Persistent until cleared</td>
                    <td className="p-3">Records your privacy consent choice and optional category toggles.</td>
                  </tr>
                  <tr>
                    <td className="p-3"><code>nuk_selected_city</code></td>
                    <td className="p-3 font-medium">Preference (Optional)</td>
                    <td className="p-3">Persistent while consented</td>
                    <td className="p-3">Remembers your selected North Karnataka city across visits when enabled.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#111827] mb-2">3. Analytics, Marketing &amp; Third-Party Tools</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Analytics &amp; Marketing:</strong> UK RentServe does not currently load third-party analytics
                scripts or advertising/marketing tracking cookies, and does not sell user data. Any future optional analytics
                would remain disabled until you explicitly opt in.
              </li>
              <li>
                <strong>Third-Party Authentication Providers:</strong> When you choose to verify your mobile number via{' '}
                <em>Phone.Email OTP</em> or sign in with <em>Google Sign-In</em> on authentication pages, those respective
                identity providers may set their own security/session cookies solely to complete your sign-in request.
              </li>
              <li>
                <strong>Maps &amp; Location Services:</strong> Interactive OpenStreetMap / geolocation controls request your
                explicit browser permission and do not store location tracking cookies without permission.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#111827] mb-2">4. Managing or Withdrawing Your Consent</h2>
            <p className="mb-3">
              Current consent status:{' '}
              <strong className="text-[#111827]">
                {consent
                  ? `${consent.choice} (Preferences: ${consent.functional ? 'Enabled' : 'Disabled'}, Analytics: ${consent.analytics ? 'Enabled' : 'Disabled'})`
                  : 'No preference saved yet'}
              </strong>
              .
            </p>
            <p className="mb-4">
              You can change or withdraw optional preferences at any time via the button below or the{' '}
              <em>Cookie Preferences</em> link in the website footer. You can also clear or block cookies and local
              storage from your browser&apos;s Privacy &amp; Security settings (note that blocking session storage may sign
              you out).
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openCookiePreferences}
                className="px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#A50D26] text-white text-sm font-semibold transition-colors"
              >
                Manage Cookie Preferences
              </button>
              <Link
                to="/privacy"
                className="px-5 py-2.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FFFAF5] text-[#111827] text-sm font-semibold transition-colors"
              >
                Read Privacy Policy
              </Link>
            </div>
          </section>

          <section className="pt-4 border-t border-[#E5E7EB]">
            <h2 className="text-xl font-bold text-[#111827] mb-2">5. Contact Information</h2>
            <p className="mb-2">For privacy, cookie, or data requests, contact UK RentServe:</p>
            <ul className="space-y-1 text-sm">
              <li>
                <strong>Email:</strong>{' '}
                <a href="mailto:ukrentserve@gmail.com" className="text-[#C8102E] font-semibold hover:underline">
                  ukrentserve@gmail.com
                </a>
              </li>
              <li>
                <strong>Phone:</strong>{' '}
                <a href="tel:+918151074334" className="text-[#C8102E] font-semibold hover:underline">
                  +91 8151074334
                </a>
              </li>
              <li>
                <strong>Office:</strong> Navanagar / Sector 10, Bagalkot, Karnataka – 587102
              </li>
            </ul>
            <p className="mt-4 text-xs text-[#4B5563]">
              Compliance note: Storage inventory matches active client code; legal sign-off for jurisdiction-specific updates
              should be reviewed periodically with legal counsel.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
