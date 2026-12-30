import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Info } from 'lucide-react';
import { api, unwrapItems } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ErrorBox, SpinnerOverlay, EmptyState } from '../components/ui';

export default function Notifications() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api('notifications');
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    try {
      await api('notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to mark notifications read.', 'error');
    }
  };

  const markOneRead = async (id) => {
    try {
      await api(`notifications/${id}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      showToast(err.message || 'Could not update notification status.', 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span className="eyebrow">UPDATES</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] flex items-center gap-2 mt-1">
            <Bell size={24} className="text-[#C8102E]" />
            Notifications
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
            Real-time alerts for bookings, transport dispatches, and account updates.
          </p>
        </div>

        {items.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#C8102E] hover:bg-[#FDF2F4]"
          >
            <CheckCheck size={14} />
            Mark all read
          </button>
        )}
      </div>

      {error && <ErrorBox message={error} />}

      {loading ? (
        <SpinnerOverlay label="Loading notifications…" />
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => !n.isRead && markOneRead(n._id)}
              className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-start gap-3.5 ${
                n.isRead
                  ? 'bg-white border-[#E5E7EB] opacity-85'
                  : 'bg-[#FDF2F4]/50 border-rose-200 shadow-2xs'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#C8102E]">
                <Info size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#111827] truncate">{n.title || 'Notification'}</h2>
                  <span className="text-[11px] text-[#4B5563] shrink-0">
                    {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4B5563] mt-1 leading-relaxed">
                  {n.message || n.description || ''}
                </p>
              </div>
              {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#C8102E] mt-2 shrink-0" />}
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No notifications yet"
          description="Booking updates, transport confirmations, and account alerts will appear here."
        />
      )}
    </div>
  );
}
