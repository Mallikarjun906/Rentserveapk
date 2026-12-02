import { Link } from 'react-router-dom';
import { openCookiePreferences, readCookieConsent } from '../components/CookieBanner';

export default function CookiePolicy() {
  const consent = readCookieConsent();

  return (
    <div className="wrap page" style={{ maxWidth: '920px', margin: '40px auto', padding: '0 20px' }}>
      <div style={{ marginBottom: '32px' }}>
        <span className="badge" style={{ backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 800, padding: '4px 12px', borderRadius: '4px' }}>
          COOKIE &amp; STORAGE POLICY
        </span>
        <h1 style={{ fontSize: '32px', fontWeight: 900, color: 'var(--navy)', marginTop: '12px', marginBottom: '8px' }}>
          Cookie &amp; Local Storage Policy
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: '14px' }}>
          Effective Date: 1 May 2025 · Last Updated: 2 December 2026
        </p>
      </div>

      <div className="card" style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid var(--border)', lineHeight: '1.7', fontSize: '15px', color: '#334155' }}>
        <section style={{ marginBottom: '28px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--navy)', marginBottom: '10px' }}>
            1. What Are Cookies and Browser Storage?
          </h2>
          <p>
            Cookies, session storage, and browser local storage are small browser records saved on your device when
            you use <b>NUK RentServe</b>. They keep your login session secure and remember your selected preferences.
          </p>
        </section>

        <section style={{ marginBottom: '28px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--navy)', marginBottom: '10px' }}>
            2. Actual Storage Keys Used on UK RentServe
          </h2>
          <p>
            In accordance with strict data minimization, <b>no optional analytics or advertising scripts are loaded
            before explicit consent</b>, and we never sell personal information.
          </p>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: '540px', borderCollapse: 'collapse', marginTop: '14px', marginBottom: '14px', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9', textAlign: 'left', borderBottom: '2px solid #CBD5E1' }}>
                  <th style={{ padding: '10px' }}>Identifier / Key</th>
                  <th style={{ padding: '10px' }}>Category</th>
                  <th style={{ padding: '10px' }}>Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '10px' }}><code>nuk_access_token</code> / <code>nuk_refresh_token</code></td>
                  <td style={{ padding: '10px' }}>Strictly Essential</td>
                  <td style={{ padding: '10px' }}>Session storage JWT tokens authenticating your API requests.</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '10px' }}><code>nuk_user</code></td>
                  <td style={{ padding: '10px' }}>Strictly Essential</td>
                  <td style={{ padding: '10px' }}>Basic session metadata (name, role, city) for dashboard routing.</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '10px' }}><code>nuk_selected_city</code></td>
                  <td style={{ padding: '10px' }}>Functional</td>
                  <td style={{ padding: '10px' }}>Remembers your selected North Karnataka city across visits.</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '10px' }}><code>nuk_cookie_consent</code></td>
                  <td style={{ padding: '10px' }}>Preferences</td>
                  <td style={{ padding: '10px' }}>Stores your consent decision and category toggles.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ marginBottom: '12px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--navy)', marginBottom: '10px' }}>
            3. Manage Your Consent Preferences
          </h2>
          <p>
            Current status:{' '}
            <b>
              {consent
                ? `${consent.choice} (Functional: ${consent.functional ? 'Enabled' : 'Disabled'}, Analytics: ${consent.analytics ? 'Enabled' : 'Disabled'})`
                : 'No preference saved yet'}
            </b>
            . You can update your choices at any time below or from the website footer.
          </p>
          <div style={{ marginTop: '16px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button
              className="btn btn-primary"
              type="button"
              onClick={openCookiePreferences}
            >
              Customize Cookie Preferences
            </button>
            <Link to="/privacy" className="btn btn-outline">
              Read Privacy Policy
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
