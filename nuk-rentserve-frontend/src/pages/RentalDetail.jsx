import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin, Share2, Calendar, MessageSquare, ChevronRight,
  CheckCircle2, ExternalLink, Phone, ShieldCheck, ArrowLeft, Heart, Building2
} from 'lucide-react';
import { api, readToken, readUser } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useFavourites } from '../context/FavouritesContext';
import { SpinnerOverlay, ErrorBox, rupee } from '../components/ui';
import EnquiryModal from '../components/EnquiryModal';
import ReviewSection from '../components/ReviewSection';

export default function RentalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isSaved, toggleFavourite } = useFavourites();
  const user = readUser();
  const [startingChat, setStartingChat] = useState(false);

  const handleStartChat = async () => {
    if (!readToken() || !user) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    const recipientId = item?.ownerId?._id || item?.ownerId;
    if (!recipientId || String(recipientId) === String(user.id)) {
      showToast('You cannot start a chat with your own listing.', 'error');
      return;
    }
    setStartingChat(true);
    try {
      const res = await api('chat/conversation', {
        method: 'POST',
        body: { recipientId, propertyId: id, title: item?.title || 'Property Enquiry' },
      });
      const convId = res?.conversationId || res?.id || res?.bookingId;
      navigate(convId ? `/messages/${convId}` : '/messages');
    } catch (err) {
      showToast(err.message || 'Unable to start chat.', 'error');
    } finally {
      setStartingChat(false);
    }
  };

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [moveInDate, setMoveInDate] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingNotice, setBookingNotice] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [showEnquiry, setShowEnquiry] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`properties/${id}`)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Property listing not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleRequestBooking = async (e) => {
    e.preventDefault();
    setBookingNotice('');
    setBookingError('');

    if (!readToken() || !user) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }

    if (!['customer', 'owner'].includes(user.role)) {
      setBookingError('Please sign in with a customer account to request a property booking.');
      return;
    }

    setBookingBusy(true);
    try {
      const res = await api('bookings', {
        method: 'POST',
        body: {
          propertyId: id,
          bookingType: 'property',
          requestedMoveInDate: moveInDate || undefined,
          message: bookingMessage.trim()
        }
      });
      setBookingNotice(res?.message || 'Booking request sent to the property owner.');
      setBookingMessage('');
      showToast('Booking request sent!', 'success');
    } catch (err) {
      setBookingError(err.message || 'Could not submit booking request.');
    } finally {
      setBookingBusy(false);
    }
  };

  if (loading) return <SpinnerOverlay label="Loading property details…" />;

  if (error || !item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <ErrorBox message={error || 'This rental property could not be found.'} />
        <Link to="/rentals" className="inline-flex items-center gap-2 text-sm font-bold text-[#c51d37] hover:underline">
          <ArrowLeft size={16} /> Back to rentals
        </Link>
      </div>
    );
  }

  const title = item.title || item.name || 'Rental Property';
  const location = item.location || item.city || 'North Karnataka';
  const rent = item.rent ?? 0;
  const deposit = item.deposit ?? 0;
  const period = item.rentPeriod || 'month';
  const owner = item.ownerId;

  const uploadedImages = Array.isArray(item.images)
    ? item.images.map((img) => img?.url || img).filter(Boolean)
    : [];

  const facilities = Array.isArray(item.facilities) ? item.facilities : [];
  const saved = isSaved(id);

  return (
    <div className="min-h-screen bg-[#fffdfb] pb-20">
      {showEnquiry && (
        <EnquiryModal
          listingId={id}
          listingTitle={title}
          listingType="property"
          onClose={() => setShowEnquiry(false)}
        />
      )}

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200/80 py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <Link to="/" className="hover:text-[#c51d37]">Home</Link>
            <ChevronRight size={12} className="shrink-0" />
            <Link to="/rentals" className="hover:text-[#c51d37]">Rentals</Link>
            <ChevronRight size={12} className="shrink-0" />
            <span className="text-[#c51d37] font-bold truncate">{title}</span>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavourite(id)}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
                saved
                  ? 'bg-[#fff0f2] border-[#c51d37]/40 text-[#c51d37]'
                  : 'border-slate-200 text-slate-600 hover:text-[#c51d37]'
              }`}
            >
              <Heart size={13} className={saved ? 'fill-[#c51d37]' : ''} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: `${title} · UK RentServe`, url: window.location.href });
                } else {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast('Listing link copied!', 'success');
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#c51d37] shrink-0"
            >
              <Share2 size={14} />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Title Row */}
        <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider bg-[#c51d37] text-white px-3 py-0.5 rounded-full">
                {item.type || 'Rental'}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 size={13} /> Zero Brokerage
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500 mt-2">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} className="text-[#c51d37] shrink-0" />
                {item.address ? `${item.address}, ${location}` : location}
              </span>
            </div>
          </div>

          <div className="text-left md:text-right shrink-0">
            <span className="text-[11px] text-slate-400 uppercase font-bold tracking-wider block">
              Rent
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {rupee(rent)}
              <span className="text-sm font-medium text-slate-500 ml-1">/ {period}</span>
            </div>
          </div>
        </div>

        {/* Uploaded Photo Gallery */}
        {uploadedImages.length === 0 ? (
          <div className="mb-8 h-52 sm:h-64 rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-rose-50/40 to-slate-100 flex flex-col items-center justify-center text-slate-500">
            <Building2 size={40} className="text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700 m-0">Photos not uploaded by owner yet</p>
            <p className="text-xs text-slate-500 mt-1">Message or request a visit to inspect this property.</p>
          </div>
        ) : uploadedImages.length === 1 ? (
          <div className="mb-8 h-[280px] sm:h-[400px] rounded-3xl overflow-hidden bg-slate-100">
            <img src={uploadedImages[0]} alt={title} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8 h-[280px] sm:h-[400px] rounded-3xl overflow-hidden bg-slate-100">
            <div className="md:col-span-2 h-full overflow-hidden">
              <img src={uploadedImages[0]} alt={title} className="w-full h-full object-cover" />
            </div>
            <div className="hidden md:grid md:col-span-2 grid-cols-2 gap-3 h-full">
              {uploadedImages.slice(1, 5).map((src, idx) => (
                <div key={idx} className="h-full overflow-hidden bg-slate-100">
                  <img src={src} alt={`${title} view ${idx + 2}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-slate-900 mb-3">
                About this property
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {item.description || 'Contact the property owner directly to inspect rooms, lease terms, and move-in dates.'}
              </p>

              <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#fff0f2] text-[#c51d37] flex items-center justify-center shrink-0">
                    <MapPin size={19} />
                  </div>
                  <div>
                    <b className="text-sm font-bold text-slate-900 block">
                      {item.address || location}
                    </b>
                    <span className="text-xs text-slate-500">{location}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    window.open(
                      `https://www.google.com/maps/search/${encodeURIComponent((item.address || '') + ' ' + location)}`,
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#c51d37] hover:bg-[#fff0f2] shrink-0 self-start sm:self-center"
                >
                  Open in Maps
                  <ExternalLink size={12} />
                </button>
              </div>
            </div>

            {/* Facilities */}
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-slate-900 mb-4">
                Facilities &amp; Amenities
              </h2>
              {facilities.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {facilities.map((fac) => (
                    <div
                      key={String(fac)}
                      className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs sm:text-sm font-semibold text-slate-800"
                    >
                      <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                      <span>{String(fac)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 m-0">
                  Specific amenities were not listed. Chat with or call the owner to confirm available facilities.
                </p>
              )}
            </div>

            {/* Owner Details */}
            {owner && (
              <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#fff0f2] text-[#c51d37] flex items-center justify-center font-extrabold text-lg">
                    {(owner.name?.[0] || 'O').toUpperCase()}
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      Listed by Property Owner
                    </span>
                    <b className="text-base font-bold text-slate-900">{owner.name || 'Owner'}</b>
                    {owner.location && (
                      <span className="block text-xs text-slate-500">{owner.location}</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={startingChat}
                    onClick={handleStartChat}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c51d37] text-white text-xs font-bold hover:bg-[#97142b] disabled:opacity-50"
                  >
                    <MessageSquare size={14} />
                    {startingChat ? 'Opening Chat…' : 'Chat with Owner'}
                  </button>
                  {owner.phone && (
                    <a
                      href={`tel:${owner.phone}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      <Phone size={14} />
                      {owner.phone}
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8">
              <ReviewSection listingId={id} listingType="property" />
            </div>
          </div>

          {/* Sticky Booking + Enquiry Sidebar */}
          <aside
            id="booking-section"
            className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-3xl p-6 shadow-xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div>
                <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                  Monthly / Stay Tariff
                </span>
                <span className="text-2xl font-extrabold text-slate-900">{rupee(rent)}</span>
                <span className="text-xs text-slate-500 ml-1">/ {period}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <ShieldCheck size={12} /> Direct Owner
              </span>
            </div>

            <form onSubmit={handleRequestBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Requested Move-in Date
                </label>
                <div className="relative">
                  <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-[#c51d37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Message to Owner
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={bookingMessage}
                  onChange={(e) => setBookingMessage(e.target.value)}
                  placeholder="Share occupancy details or when you plan to visit/move in."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 outline-none focus:border-[#c51d37]"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-500">
                  <span>Base Rent</span>
                  <b className="text-slate-900">{rupee(rent)}</b>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Security Deposit</span>
                  <b className="text-slate-900">{deposit ? rupee(deposit) : 'Discuss with owner'}</b>
                </div>
              </div>

              {bookingNotice && <div className="notice success">{bookingNotice}</div>}
              {bookingError && <div className="notice error">{bookingError}</div>}

              <button
                type="submit"
                disabled={bookingBusy}
                className="w-full py-3 rounded-xl bg-[#c51d37] hover:bg-[#97142b] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-sm transition-colors"
              >
                {bookingBusy ? 'Sending Request…' : 'Request Property Booking'}
              </button>

              <button
                type="button"
                onClick={() => setShowEnquiry(true)}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <MessageSquare size={15} className="text-[#c51d37]" />
                Send Quick Enquiry
              </button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
