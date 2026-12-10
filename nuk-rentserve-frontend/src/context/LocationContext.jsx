import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { readCookieConsent } from '../components/CookieBanner';

const LocationContext = createContext(null);
const STORAGE_KEY = 'nuk_selected_city';

export function LocationProvider({ children }) {
  const [city, setCityState] = useState(() => {
    try {
      const consent = readCookieConsent();
      if (consent && consent.functional === false) return 'Bagalkot';
      return localStorage.getItem(STORAGE_KEY) || 'Bagalkot';
    } catch {
      return 'Bagalkot';
    }
  });

  useEffect(() => {
    const onConsentChange = (e) => {
      const next = e?.detail || readCookieConsent();
      try {
        if (next && next.functional === false) {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {}
    };
    window.addEventListener('nuk-cookie-consent-change', onConsentChange);
    return () => window.removeEventListener('nuk-cookie-consent-change', onConsentChange);
  }, []);

  const setCity = useCallback((nextCity) => {
    const clean = String(nextCity || '').trim() || 'Bagalkot';
    setCityState(clean);
    try {
      const consent = readCookieConsent();
      if (consent?.functional === true) {
        localStorage.setItem(STORAGE_KEY, clean);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {}
  }, []);

  return (
    <LocationContext.Provider value={{ city, setCity }}>
      {children}
    </LocationContext.Provider>
  );
}

export const useLocationCity = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) return { city: 'Bagalkot', setCity: () => {} };
  return ctx;
};
