import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar, MapPin, CheckCircle2, XCircle,
  Wrench, Home, Phone, RefreshCw
} from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Chip, EmptyState, ErrorBox, SpinnerOverlay, rupee } from '../components/ui';

export default function MyBookings() {
  const user = readUser();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isPartner = ['provider', 'owner', 'admin'].includes(user?.role);

  const [activeView, setActiveView] = useState(user?.role === 'provider' ? 'received' : 'mine');
  const [filter, setFilter] = useState('all');
  const [mine, setMine] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, rRes] = await Promise.allSettled([
        api('bookings/mine'),
        isPartner ? api('bookings/received') : Promise.resolve([])
      ]);
      if (mRes.status === 'fulfilled') setMine(unwrapItems(mRes.value));
      else setError(mRes.reason?.message || 'Unable to load bookings.');

      if (rRes.status === 'fulfilled') setReceived(unwrapItems(rRes.value));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    setBusyId(id);
    try {
      await api(`bookings/${id}/status`, { method: 'PATCH', body: { status } });
      showToast(`Booking ${status}.`, 'success');
      await load();
    } catch (err) {
      showToast(err.message || 'Unable to update booking status.', 'error');
    } finally {
      setBusyId('');
    }
  };

  const list = (activeView === 'mine' ? mine : received).filter((b) =>
    filter === 'all' ? true : b.bookingType === filter
  );

  const statusBadge = (status) => {
    if (status === 'accepted') return 'bg-blue-50 text-blue-700 border-blue-200';
    if (status === 'in_progress') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (['rejected', 'cancelled'].includes(status)) return 'bg-rose-50 text-[#C8102E] border-rose-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="min-h-screen bg-[#FFFAF5] pb-12">
      <div className="bg-white border-b border-[#E5E7EB] py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="eyebrow">BOOKINGS &amp; VISITS</span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                My Bookings
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Track rental viewing requests and home service visits connected to your account.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isPartner && (
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveView('mine')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
                      activeView === 'mine' ? 'bg-white text-[#C8102E] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Sent ({mine.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('received')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
                      activeView === 'received' ? 'bg-white text-[#C8102E] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Received ({received.length})
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={load}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw size={13} />
                Refresh
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100">
            <Chip active={filter === 'all'} onClick={() => setFilter('all')}>All</Chip>
            <Chip active={filter === 'property'} onClick={() => setFilter('property')}>
              <Home size={13} /> Rentals
            </Chip>
            <Chip active={filter === 'service'} onClick={() => setFilter('service')}>
              <Wrench size={13} /> Services
            </Chip>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {error && <ErrorBox message={error} />}

        {loading ? (
          <SpinnerOverlay label="Loading bookings…" />
        ) : list.length > 0 ? (
          <div className="space-y-4">
            {list.map((b) => {
              const isService = b.bookingType === 'service';
              const title = isService
                ? `${b.category || b.serviceCategory || 'Service'} Visit`
                : b.propertyId?.title || 'Rental Booking';
              const partner = activeView === 'mine' ? (isService ? b.providerId : b.ownerId) : b.customerId;
              const dateVal = b.scheduledDate || b.requestedMoveInDate || b.createdAt;
              const isRowBusy = busyId === b._id;

              return (
                <article
                  key={b._id}
                  className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#C8102E]">
                          {isService ? 'SERVICE' : 'PROPERTY'}
                        </span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border capitalize ${statusBadge(b.status)}`}>
                          {b.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <h2 className="font-extrabold text-lg text-[#111827]">{title}</h2>
                    </div>

                    {b.propertyId?.rent != null && (
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-[#4B5563] uppercase font-bold block">Rent</span>
                        <b className="text-base font-extrabold text-[#111827]">{rupee(b.propertyId.rent)}/mo</b>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-y border-[#E5E7EB] text-xs mb-4">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-[#C8102E] shrink-0" />
                      <span>
                        <small className="block text-[#4B5563]">Date</small>
                        <b className="text-[#111827]">{dateVal ? new Date(dateVal).toLocaleDateString('en-IN') : 'Flexible'}</b>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-[#C8102E] shrink-0" />
                      <span className="truncate">
                        <small className="block text-[#4B5563]">Location</small>
                        <b className="text-[#111827] truncate">{b.location || b.propertyId?.location || 'North Karnataka'}</b>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span className="truncate">
                        <small className="block text-[#4B5563]">{activeView === 'mine' ? 'Partner' : 'Customer'}</small>
                        <b className="text-[#111827] truncate">{partner?.name || 'Assigned upon confirmation'}</b>
                      </span>
                    </div>
                  </div>

                  {b.message && (
                    <p className="text-xs sm:text-sm text-[#4B5563] mb-4">{b.message}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-[#4B5563]">
                      Created {new Date(b.createdAt).toLocaleString()}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeView === 'received' && b.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => updateStatus(b._id, 'accepted')}
                            className="btn btn-small"
                          >
                            {isRowBusy ? 'Updating…' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => updateStatus(b._id, 'rejected')}
                            className="btn btn-small btn-outline"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {activeView === 'mine' && b.status === 'pending' && (
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() => updateStatus(b._id, 'cancelled')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 text-[#C8102E] text-xs font-bold hover:bg-[#FDF2F4] transition-colors disabled:opacity-50"
                        >
                          <XCircle size={13} />
                          {isRowBusy ? 'Cancelling…' : 'Cancel'}
                        </button>
                      )}

                      {partner?.phone && (
                        <a
                          href={`tel:${partner.phone}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                        >
                          <Phone size={12} />
                          {partner.phone}
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No bookings found"
            description="Your property viewing requests and service bookings will appear here."
            actionText="Explore Rentals"
            onReset={() => navigate('/rentals')}
            secondaryTo="/services"
            secondaryText="Browse Services"
          />
        )}

        <div className="mt-8 flex gap-3 flex-wrap">
          <Link to="/rentals" className="btn btn-small btn-outline">Browse Rentals</Link>
          <Link to="/services" className="btn btn-small btn-outline">Browse Services</Link>
        </div>
      </div>
    </div>
  );
}
