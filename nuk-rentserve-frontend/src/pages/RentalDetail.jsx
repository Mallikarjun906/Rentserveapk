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
        <Link to="/rentals" className="inline-flex items-center gap-2 text-sm font-bold text-[#C8102E] hover:underline">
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
  const isVerified = Boolean(item.verified === true || item.approvalStatus === 'approved' || item.status === 'approved');

  return (
    <div className="min-h-screen bg-[#FFFAF5] pb-16">
      {showEnquiry && (
        <EnquiryModal
          listingId={id}
          listingTitle={title}
          listingType="property"
          onClose={() => setShowEnquiry(false)}
        />
      )}

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-[#E5E7EB] py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B] min-w-0">
            <Link to="/" className="hover:text-[#C8102E]">Home</Link>
            <ChevronRight size={12} className="shrink-0" />
            <Link to="/rentals" className="hover:text-[#C8102E]">Rentals</Link>
            <ChevronRight size={12} className="shrink-0" />
            <span className="text-[#111827] font-semibold truncate">{title}</span>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavourite(id)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                saved
                  ? 'bg-[#FDF2F4] border-[#C8102E]/40 text-[#C8102E]'
                  : 'border-[#E5E7EB] text-[#64748B] hover:text-[#C8102E]'
              }`}
            >
              <Heart size={13} className={saved ? 'fill-[#C8102E]' : ''} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: `${title} · UK RentServe`, url: window.location.href }).catch(() => {});
                } else {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast('Listing link copied!', 'success');
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#C8102E] shrink-0"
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
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#111827] text-white px-2.5 py-0.5 rounded">
                {item.type || 'Rental'}
              </span>
              {isVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  <CheckCircle2 size={13} /> Verified
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#4B5563] mt-2">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} className="text-[#C8102E] shrink-0" />
                {item.address ? `${item.address}, ${location}` : location}
              </span>
            </div>
          </div>

          <div className="text-left shrink-0">
            <span className="text-[11px] text-[#4B5563] uppercase font-semibold tracking-wider block">
              Rent
            </span>
            <div className="text-2xl sm:text-3xl font-bold text-[#111827]">
              {rupee(rent)}
              <span className="text-sm font-medium text-[#4B5563] ml-1">/ {period}</span>
            </div>
          </div>
        </div>

        {/* Uploaded Photo Gallery */}
        {uploadedImages.length === 0 ? (
          <div className="mb-8 h-52 sm:h-60 rounded-xl border border-[#E5E7EB] bg-white flex flex-col items-center justify-center text-[#4B5563]">
            <Building2 size={38} className="text-slate-300 mb-2" strokeWidth={1.75} />
            <p className="text-sm font-semibold text-[#111827] m-0">Photos not uploaded by owner yet</p>
            <p className="text-xs text-[#4B5563] mt-1">Message or request a visit to inspect this property.</p>
          </div>
        ) : uploadedImages.length === 1 ? (
          <div className="mb-8 h-[280px] sm:h-[400px] rounded-xl overflow-hidden bg-slate-100 border border-[#E5E7EB]">
            <img
              src={uploadedImages[0]}
              alt={title}
              width={1200}
              height={400}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8 h-[280px] sm:h-[400px] rounded-xl overflow-hidden bg-slate-100 border border-[#E5E7EB]">
            <div className="md:col-span-2 h-full overflow-hidden">
              <img
                src={uploadedImages[0]}
                alt={title}
                width={800}
                height={400}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="hidden md:grid md:col-span-2 grid-cols-2 gap-3 h-full">
              {uploadedImages.slice(1, 5).map((src, idx) => (
                <div key={idx} className="h-full overflow-hidden bg-slate-100">
                  <img
                    src={src}
                    alt={`${title} view ${idx + 2}`}
                    width={400}
                    height={194}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
              <h2 className="text-lg font-bold text-[#111827] mb-3">
                About this property
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed whitespace-pre-line">
                {item.description || 'Contact the property owner directly to inspect rooms, lease terms, and move-in dates.'}
              </p>

              <div className="mt-6 pt-5 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center shrink-0">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <b className="text-sm font-semibold text-[#111827] block">
                      {item.address || location}
                    </b>
                    <span className="text-xs text-[#4B5563]">{location}</span>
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#C8102E] hover:bg-[#FDF2F4] shrink-0 self-start sm:self-center transition-colors"
                >
                  Open in Maps
                  <ExternalLink size={12} />
                </button>
              </div>
            </div>

            {/* Facilities */}
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
              <h2 className="text-lg font-bold text-[#111827] mb-4">
                Facilities &amp; Amenities
              </h2>
              {facilities.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
                  {facilities.map((fac) => (
                    <div
                      key={String(fac)}
                      className="flex items-center gap-2 py-1 text-xs sm:text-sm font-medium text-[#111827]"
                    >
                      <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                      <span>{String(fac)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#64748B] m-0">
                  Specific amenities were not listed. Chat with or call the owner to confirm available facilities.
                </p>
              )}
            </div>

            {/* Owner Details */}
            {owner && (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-lg bg-[#FDF2F4] border border-[#E5E7EB] text-[#C8102E] flex items-center justify-center font-bold text-lg">
                    {(owner.name?.[0] || 'O').toUpperCase()}
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">
                      Listed by Property Owner
                    </span>
                    <b className="text-base font-semibold text-[#111827]">{owner.name || 'Owner'}</b>
                    {owner.location && (
                      <span className="block text-xs text-[#64748B]">{owner.location}</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={startingChat}
                    onClick={handleStartChat}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#9E0B22] disabled:opacity-50 transition-colors"
                  >
                    <MessageSquare size={14} />
                    {startingChat ? 'Opening Chat…' : 'Chat with Owner'}
                  </button>
                  {owner.phone && (
                    <a
                      href={`tel:${owner.phone}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      <Phone size={14} />
                      {owner.phone}
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
              <ReviewSection listingId={id} listingType="property" />
            </div>
          </div>

          {/* Sticky Booking + Enquiry Sidebar */}
          <aside
            id="booking-section"
            className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB] mb-5">
              <div>
                <span className="text-[11px] text-[#64748B] font-semibold uppercase tracking-wider block">
                  Monthly / Stay Tariff
                </span>
                <span className="text-2xl font-bold text-[#111827]">{rupee(rent)}</span>
                <span className="text-xs text-[#64748B] ml-1">/ {period}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                <ShieldCheck size={12} /> Direct Owner
              </span>
            </div>

            <form onSubmit={handleRequestBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Requested Move-in Date
                </label>
                <div className="relative">
                  <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm font-medium text-[#111827] focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Message to Owner
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={bookingMessage}
                  onChange={(e) => setBookingMessage(e.target.value)}
                  placeholder="Share occupancy details or when you plan to visit/move in."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm text-[#111827] focus:border-[#C8102E]"
                />
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] text-xs space-y-1.5">
                <div className="flex justify-between text-[#4B5563]">
                  <span>Base Rent</span>
                  <b className="text-[#111827]">{rupee(rent)}</b>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <span>Security Deposit</span>
                  <b className="text-[#111827]">{deposit ? rupee(deposit) : 'Discuss with owner'}</b>
                </div>
              </div>

              {bookingNotice && <div className="notice success">{bookingNotice}</div>}
              {bookingError && <div className="notice error">{bookingError}</div>}

              <button
                type="submit"
                disabled={bookingBusy}
                className="w-full py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white font-semibold text-xs sm:text-sm transition-colors"
              >
                {bookingBusy ? 'Sending Request…' : 'Request Property Booking'}
              </button>

              <button
                type="button"
                onClick={() => setShowEnquiry(true)}
                className="w-full py-2.5 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#F8FAFC] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <MessageSquare size={15} className="text-[#C8102E]" />
                Send Quick Enquiry
              </button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
