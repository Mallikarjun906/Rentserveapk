import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin, Calendar, MessageSquare, ChevronRight, ShieldCheck,
  Clock, ArrowLeft, Phone, Wrench
} from 'lucide-react';
import { api, readToken, readUser } from '../services/api';
import { useToast } from '../context/ToastContext';
import { SpinnerOverlay, ErrorBox, rupee } from '../components/ui';
import EnquiryModal from '../components/EnquiryModal';
import ReviewSection from '../components/ReviewSection';

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = readUser();
  const [startingChat, setStartingChat] = useState(false);

  const handleStartChat = async () => {
    if (!readToken() || !user) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    const recipientId = item?.providerId?._id || item?.providerId;
    if (!recipientId || String(recipientId) === String(user.id)) {
      showToast('You cannot start a chat with your own service listing.', 'error');
      return;
    }
    setStartingChat(true);
    try {
      const res = await api('chat/conversation', {
        method: 'POST',
        body: { recipientId, serviceId: id, title: item?.title || 'Service Enquiry' },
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

  const [scheduledDate, setScheduledDate] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingNotice, setBookingNotice] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [showEnquiry, setShowEnquiry] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`services/${id}`)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Service listing not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleBookService = async (e) => {
    e.preventDefault();
    setBookingNotice('');
    setBookingError('');

    if (!readToken() || !user) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    if (!['customer', 'owner'].includes(user.role)) {
      setBookingError('Please sign in with a customer account to book this service.');
      return;
    }

    setBookingBusy(true);
    try {
      const cat = item?.categoryId?.name || item?.category?.name || item?.category || 'Home Service';
      const provId = item?.providerId?._id || item?.providerId;
      const res = await api('bookings', {
        method: 'POST',
        body: {
          bookingType: 'service',
          serviceId: id,
          ...(provId ? { providerId: provId } : {}),
          category: cat,
          serviceCategory: cat,
          scheduledDate: scheduledDate || undefined,
          location: item?.location || user.location || 'Bagalkot',
          message: bookingMessage.trim() || `Requested visit for ${item?.title || cat}.`
        }
      });
      setBookingNotice(res?.message || 'Service booking request submitted.');
      setBookingMessage('');
      showToast('Booking request sent!', 'success');
    } catch (err) {
      setBookingError(err.message || 'Could not submit service booking.');
    } finally {
      setBookingBusy(false);
    }
  };

  if (loading) return <SpinnerOverlay label="Loading service details…" />;

  if (error || !item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <ErrorBox message={error || 'Service listing not found.'} />
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-bold text-[#C8102E] hover:underline">
          <ArrowLeft size={16} /> Back to services
        </Link>
      </div>
    );
  }

  const title = item.title || item.name || 'Local Service';
  const category = item.categoryId?.name || item.category?.name || item.category || 'Local Service';
  const location = item.location || item.city || 'North Karnataka';
  const provider = item.providerId;
  const image = item.images?.[0]?.url || item.images?.[0] || item.image || '';

  let priceDisplay = 'Contact for quote';
  if (item.priceRange?.min != null && (item.priceRange.min > 0 || item.priceRange.max > 0)) {
    priceDisplay =
      item.priceRange.max && item.priceRange.max !== item.priceRange.min
        ? `${rupee(item.priceRange.min)}–${rupee(item.priceRange.max)}`
        : `From ${rupee(item.priceRange.min)}`;
  } else if (item.price) {
    priceDisplay = String(item.price);
  }

  const isVerified = Boolean(
    item.verified === true ||
      item.approvalStatus === 'approved' ||
      item.status === 'approved' ||
      provider?.verificationStatus === 'verified' ||
      provider?.approvalStatus === 'approved'
  );

  return (
    <div className="min-h-screen bg-[#FFFAF5] pb-12">
      {showEnquiry && (
        <EnquiryModal
          listingId={id}
          listingTitle={title}
          listingType="service"
          onClose={() => setShowEnquiry(false)}
        />
      )}

      <div className="bg-white border-b border-[#E5E7EB] py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#C8102E]">Home</Link>
          <ChevronRight size={12} />
          <Link to="/services" className="hover:text-[#C8102E]">Services</Link>
          <ChevronRight size={12} />
          <span className="text-[#111827] font-semibold truncate">{title}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
              {image ? (
                <img
                  src={image}
                  alt={title}
                  width={800}
                  height={320}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-full h-64 sm:h-80 object-cover border-b border-[#E5E7EB]"
                />
              ) : (
                <div className="h-36 bg-[#111827] flex items-center px-6 sm:px-8 text-white border-b border-[#E5E7EB]">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
                      <Wrench size={26} />
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#F4B400]">{category}</span>
                      <p className="text-base font-semibold text-white mt-0.5">UK RentServe Local Service</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#FDF2F4] text-[#C8102E] px-2.5 py-0.5 rounded">
                    {category}
                  </span>
                  {isVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      <ShieldCheck size={13} /> Verified Provider
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] mb-3">
                  {title}
                </h1>

                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#64748B] mb-6">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} className="text-[#C8102E]" />
                    {location}
                  </span>
                  {item.workHours && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={15} className="text-[#64748B]" />
                      {item.workHours}
                    </span>
                  )}
                </div>

                <h2 className="text-base font-bold text-[#111827] mb-2">Service Details</h2>
                <p className="text-sm text-[#64748B] leading-relaxed whitespace-pre-line">
                  {item.description || 'Contact this provider to discuss scope of work, visit schedule, and rates.'}
                </p>

                {provider && (
                  <div className="mt-6 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">
                        Service Provider
                      </span>
                      <b className="text-base font-semibold text-[#111827]">{provider.name}</b>
                      {provider.location && (
                        <span className="block text-xs text-[#64748B]">{provider.location}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={startingChat}
                        onClick={handleStartChat}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#9E0B22] disabled:opacity-50 transition-colors"
                      >
                        <MessageSquare size={13} />
                        {startingChat ? 'Opening Chat…' : 'Chat with Provider'}
                      </button>
                      {provider._id && (
                        <Link
                          to={`/providers/${provider._id}`}
                          className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:bg-[#FFFAF5] transition-colors"
                        >
                          View Provider Profile
                        </Link>
                      )}
                      {provider.phone && (
                        <a
                          href={`tel:${provider.phone}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                        >
                          <Phone size={13} />
                          Call
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
              <ReviewSection listingId={id} listingType="service" />
            </div>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs">
            <div className="pb-4 border-b border-[#E5E7EB] mb-5">
              <span className="text-[11px] text-[#64748B] font-semibold uppercase tracking-wider block">
                Indicative Rate
              </span>
              <div className="text-2xl font-bold text-[#111827] mt-1">
                {priceDisplay}
                {item.payUnit && <span className="text-xs font-medium text-[#64748B] ml-1">/ {item.payUnit}</span>}
              </div>
            </div>

            <form onSubmit={handleBookService} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Preferred Date
                </label>
                <div className="relative">
                  <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm font-medium text-[#111827] focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Work Description
                </label>
                <textarea
                  rows={3}
                  value={bookingMessage}
                  onChange={(e) => setBookingMessage(e.target.value)}
                  placeholder="Describe the repair or installation needed…"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm text-[#111827] focus:border-[#C8102E]"
                />
              </div>

              {bookingNotice && <div className="notice success">{bookingNotice}</div>}
              {bookingError && <div className="notice error">{bookingError}</div>}

              <button
                type="submit"
                disabled={bookingBusy}
                className="w-full py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white font-semibold text-xs sm:text-sm transition-colors"
              >
                {bookingBusy ? 'Booking…' : 'Book Doorstep Visit'}
              </button>

              <button
                type="button"
                onClick={() => setShowEnquiry(true)}
                className="w-full py-2.5 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#F8FAFC] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <MessageSquare size={15} className="text-[#C8102E]" />
                Send Direct Enquiry
              </button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
