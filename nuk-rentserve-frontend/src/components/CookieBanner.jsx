import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const CONSENT_KEY = 'nuk_cookie_consent';

export function readCookieConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function openCookiePreferences() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('nuk-open-cookie-preferences'));
  }
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [functionalConsent, setFunctionalConsent] = useState(false);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);

  useEffect(() => {
    const saved = readCookieConsent();
    if (!saved) {
      setVisible(true);
    } else {
      setFunctionalConsent(Boolean(saved.functional));
      setAnalyticsConsent(Boolean(saved.analytics));
    }

    const onReopen = () => {
      const latest = readCookieConsent();
      if (latest) {
        setFunctionalConsent(Boolean(latest.functional));
        setAnalyticsConsent(Boolean(latest.analytics));
      }
      setVisible(true);
      setPreferencesOpen(true);
    };

    window.addEventListener('nuk-open-cookie-preferences', onReopen);
    return () => window.removeEventListener('nuk-open-cookie-preferences', onReopen);
  }, []);

  const saveConsent = (choice) => {
    const payload = {
      choice,
      timestamp: new Date().toISOString(),
      essential: true,
      functional: choice === 'all' ? true : choice === 'essential' ? false : Boolean(functionalConsent),
      analytics: choice === 'all' ? true : choice === 'essential' ? false : Boolean(analyticsConsent),
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent('nuk-cookie-consent-change', { detail: payload }));
    } catch {}
    setPreferencesOpen(false);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and Privacy Consent"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#0F172A',
        color: '#F8FAFC',
        padding: '20px 24px',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.25)',
        zIndex: 9999,
        borderTop: '2px solid #334155',
      }}
    >
      <div
        className="wrap"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: '1 1 500px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <ShieldCheck size={18} style={{ color: '#F4B400', flexShrink: 0 }} />
              <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#fff' }}>
                Your Privacy Choices · NUK RentServe
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8', lineHeight: 1.6 }}>
              We use strictly essential storage for secure authentication sessions and optional functional preferences
              such as selected city and map usability. Optional analytics are disabled by default until you consent.
              Read our{' '}
              <Link to="/cookies" style={{ color: '#38BDF8', textDecoration: 'underline' }}>
                Cookie Policy
              </Link>
              ,{' '}
              <Link to="/privacy" style={{ color: '#38BDF8', textDecoration: 'underline' }}>
                Privacy Policy
              </Link>
              , and{' '}
              <Link to="/terms" style={{ color: '#38BDF8', textDecoration: 'underline' }}>
                Terms &amp; Conditions
              </Link>
              .
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => setPreferencesOpen((v) => !v)}
              style={{
                backgroundColor: 'transparent',
                borderColor: '#64748B',
                color: '#E2E8F0',
                padding: '8px 14px',
                fontSize: '13px',
              }}
            >
              {preferencesOpen ? 'Hide Preferences' : 'Manage Preferences'}
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => saveConsent('essential')}
              style={{
                backgroundColor: '#334155',
                borderColor: '#475569',
                color: '#fff',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              Reject Non-Essential
            </button>
            <button
              type="button"
              className="btn btn-small btn-primary"
              onClick={() => saveConsent('all')}
              style={{
                backgroundColor: 'var(--red)',
                borderColor: 'var(--red)',
                color: '#fff',
                padding: '8px 20px',
                fontSize: '13px',
                fontWeight: 800,
              }}
            >
              Accept All
            </button>
          </div>
        </div>

        {preferencesOpen && (
          <div
            style={{
              backgroundColor: '#1E293B',
              padding: '16px',
              borderRadius: '8px',
              marginTop: '8px',
              border: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <b style={{ fontSize: '13px', color: '#fff' }}>Strictly Essential Storage (JWT &amp; Session)</b>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#94A3B8' }}>
                  Required for user sign-in, role routing, and mobile OTP verification. Always active.
                </p>
              </div>
              <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 800, flexShrink: 0 }}>Always Active</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <b style={{ fontSize: '13px', color: '#fff' }}>Functional Preferences &amp; Maps</b>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#94A3B8' }}>
                  Remembers your chosen North Karnataka city and interactive OpenStreetMap display preferences.
                </p>
              </div>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <input
                  type="checkbox"
                  checked={functionalConsent}
                  onChange={(e) => setFunctionalConsent(e.target.checked)}
                />
                <span style={{ fontSize: '12px', color: '#E2E8F0' }}>Enable</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <b style={{ fontSize: '13px', color: '#fff' }}>Optional Analytics</b>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#94A3B8' }}>
                  Never loaded without consent. Currently disabled by default across the platform.
                </p>
              </div>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <input
                  type="checkbox"
                  checked={analyticsConsent}
                  onChange={(e) => setAnalyticsConsent(e.target.checked)}
                />
                <span style={{ fontSize: '12px', color: '#E2E8F0' }}>Enable</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
              <button
                type="button"
                className="btn btn-small btn-primary"
                onClick={() => saveConsent('custom')}
                style={{
                  backgroundColor: 'var(--red)',
                  borderColor: 'var(--red)',
                  color: '#fff',
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: 800,
                }}
              >
                Save My Preferences
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
