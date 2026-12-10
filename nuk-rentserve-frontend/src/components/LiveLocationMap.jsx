import { useEffect, useRef, useState } from 'react';
import { Navigation, Square, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';

const CSS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const JS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
let leafletLoader = null;

function loadLeaflet() {
  if (typeof window !== 'undefined' && window.L) return Promise.resolve(window.L);
  if (!leafletLoader) {
    leafletLoader = new Promise((resolve, reject) => {
      if (!document.querySelector(`link[href="${CSS_URL}"]`)) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = CSS_URL;
        document.head.appendChild(link);
      }
      let script = document.querySelector(`script[src="${JS_URL}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = JS_URL;
        script.async = true;
        document.body.appendChild(script);
      }
      script.addEventListener('load', () => resolve(window.L), { once: true });
      script.addEventListener('error', () => reject(new Error('Map tiles library failed to load.')), { once: true });
    });
  }
  return leafletLoader;
}

export default function LiveLocationMap({ enabled = true, title = 'Live GPS Location Sharing' }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const watchIdRef = useRef(null);
  const lastPushRef = useRef(0);

  const [sharing, setSharing] = useState(false);
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const stopSharing = (msg = 'Live location sharing stopped.') => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSharing(false);
    if (msg) setStatusMsg(msg);
  };

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapRef.current || mapInstance.current) return;
        mapInstance.current = L.map(mapRef.current).setView([16.18, 75.7], 7);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(mapInstance.current);
        window.setTimeout(() => mapInstance.current?.invalidateSize(), 150);
      })
      .catch((err) => setError(err.message));

    return () => {
      cancelled = true;
      stopSharing('');
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!coords || !window.L || !mapInstance.current) return;
    const L = window.L;
    const latlng = [coords.latitude, coords.longitude];

    if (markerRef.current) mapInstance.current.removeLayer(markerRef.current);
    if (circleRef.current) mapInstance.current.removeLayer(circleRef.current);

    markerRef.current = L.circleMarker(latlng, {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#C8102E',
      fillOpacity: 1,
    })
      .addTo(mapInstance.current)
      .bindTooltip('Your Live GPS Position');

    if (coords.accuracy) {
      circleRef.current = L.circle(latlng, {
        radius: Math.min(2000, Math.max(10, coords.accuracy)),
        color: '#2563eb',
        fillColor: '#3b82f6',
        fillOpacity: 0.12,
        weight: 1,
      }).addTo(mapInstance.current);
    }

    mapInstance.current.setView(latlng, 15);
  }, [coords]);

  const startSharing = () => {
    setError('');
    setStatusMsg('');
    if (!enabled) {
      setError('Account verification must be approved before broadcasting dispatch location.');
      return;
    }
    if (!navigator.geolocation) {
      setError('This browser does not support Geolocation.');
      return;
    }
    if (watchIdRef.current !== null) return;

    setSharing(true);
    setStatusMsg('Requesting GPS permission from your browser…');

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        const point = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading ?? undefined,
          speed: position.coords.speed == null ? undefined : Math.max(0, position.coords.speed * 3.6),
          updatedAt: new Date().toISOString(),
        };
        setCoords(point);
        setError('');

        const now = Date.now();
        if (now - lastPushRef.current < 4000) return;
        lastPushRef.current = now;

        const socket = getSocket();
        socket?.emit('driver:location_update', point);

        try {
          await api('transport-bookings/location', {
            method: 'PATCH',
            body: {
              locationCoordinates: {
                latitude: point.latitude,
                longitude: point.longitude,
              },
              accuracy: point.accuracy,
              heading: point.heading,
              speed: point.speed,
            },
          });
          setStatusMsg(`Live GPS synced (${new Date().toLocaleTimeString()})`);
        } catch (err) {
          setError(err.message || 'Network failure while syncing location to backend.');
        }
      },
      (geoErr) => {
        stopSharing('');
        if (geoErr?.code === 1) {
          setError('Location permission denied. Enable browser location permission to share live coordinates.');
        } else if (geoErr?.code === 2) {
          setError('GPS signal unavailable on this device or network.');
        } else {
          setError('Location request timed out. Please ensure GPS is enabled and retry.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="eyebrow">{sharing ? '● LIVE GPS ACTIVE' : 'GPS LOCATION CONTROL'}</span>
          <h3 className="text-base font-extrabold text-slate-900 m-0">{title}</h3>
          <p className="text-xs text-slate-500 mt-1 mb-0">
            Real coordinates are read from your browser only while sharing is enabled and transmitted securely over
            HTTPS + Socket.IO.
          </p>
        </div>

        <button
          type="button"
          onClick={sharing ? () => stopSharing() : startSharing}
          disabled={!sharing && !enabled}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
            sharing
              ? 'bg-slate-900 hover:bg-slate-800 text-white'
              : 'bg-[#C8102E] hover:bg-[#9E0B22] text-white disabled:opacity-50'
          }`}
        >
          {sharing ? (
            <>
              <Square size={13} /> Stop Location Sharing
            </>
          ) : (
            <>
              <Navigation size={14} /> Enable Live Location Sharing
            </>
          )}
        </button>
      </div>

      <div
        ref={mapRef}
        className="w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
        aria-label="Live GPS location map"
      />

      {coords && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200">
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
            <CheckCircle2 size={14} /> Coordinates verified:
          </span>
          <span>
            Lat: <b>{coords.latitude.toFixed(5)}</b>
          </span>
          <span>
            Lng: <b>{coords.longitude.toFixed(5)}</b>
          </span>
          {coords.accuracy != null && (
            <span>
              Accuracy: <b>±{Math.round(coords.accuracy)} m</b>
            </span>
          )}
        </div>
      )}

      {statusMsg && !error && <p className="text-xs font-semibold text-emerald-700 m-0">{statusMsg}</p>}

      {error && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-start gap-2">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
