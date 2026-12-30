import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, readUser, readToken, unwrapItems } from '../services/api';
import { useToast } from './ToastContext';

const FavouritesContext = createContext(null);

export function FavouritesProvider({ children }) {
  const { showToast } = useToast();
  const [savedItems, setSavedItems] = useState([]);
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [loading, setLoading] = useState(false);

  const loadFavourites = useCallback(async () => {
    const user = readUser();
    const token = readToken();
    if (!user || !token) {
      setSavedItems([]);
      setSavedIds(new Set());
      return;
    }
    setLoading(true);
    try {
      const res = await api('users/me/favourites');
      const items = unwrapItems(res);
      setSavedItems(items);
      setSavedIds(new Set(items.map((item) => String(item.id || item._id))));
    } catch (err) {
      if (readToken()) {
        showToast(err.message || 'Unable to sync saved listings.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavourites();
    const sync = () => loadFavourites();
    window.addEventListener('nuk-auth-change', sync);
    return () => window.removeEventListener('nuk-auth-change', sync);
  }, [loadFavourites]);

  const isSaved = useCallback(
    (propertyId) => Boolean(propertyId && savedIds.has(String(propertyId))),
    [savedIds]
  );

  const toggleFavourite = useCallback(
    async (propertyId) => {
      if (!propertyId) return null;
      const user = readUser();
      const token = readToken();
      if (!user || !token) {
        showToast('Please sign in to save properties.', 'error');
        return null;
      }

      try {
        const res = await api(`users/me/favourites/${propertyId}`, { method: 'POST' });
        const payload = res?.data ?? res;
        const ids = Array.isArray(payload?.savedPropertyIds)
          ? payload.savedPropertyIds.map(String)
          : null;
        if (ids) {
          setSavedIds(new Set(ids));
        }
        await loadFavourites();
        showToast(
          payload?.saved ? 'Saved to your favourites.' : 'Removed from saved properties.',
          'success'
        );
        return Boolean(payload?.saved);
      } catch (err) {
        showToast(err.message || 'Could not update saved property.', 'error');
        return null;
      }
    },
    [loadFavourites, showToast]
  );

  return (
    <FavouritesContext.Provider
      value={{
        savedItems,
        savedIds,
        loading,
        isSaved,
        toggleFavourite,
        refreshFavourites: loadFavourites,
      }}
    >
      {children}
    </FavouritesContext.Provider>
  );
}

export function useFavourites() {
  const ctx = useContext(FavouritesContext);
  if (!ctx) {
    throw new Error('useFavourites must be used inside FavouritesProvider');
  }
  return ctx;
}
