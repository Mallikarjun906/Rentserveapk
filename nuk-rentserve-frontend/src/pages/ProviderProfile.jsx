import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle, MapPin, Wrench, ShieldCheck, Calendar,
  MessageSquare, ChevronRight, ArrowLeft, Phone
} from 'lucide-react';
import { api, readToken, readUser } from '../services/api';
import { useToast } from '../context/ToastContext';
import { SpinnerOverlay, ErrorBox, rupee } from '../components/ui';
import EnquiryModal from '../components/EnquiryModal';
import ReviewSection from '../components/ReviewSection';

export default function ProviderProfile() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = readUser();
  const [startingChat, setStartingChat] = useState(false);

  const handleStartChat = async () => {
    if (!readToken() || !user) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    const targetProvId = provider?.userId || provider?.providerId?._id || provider?._id || id;
    if (!targetProvId || String(targetProvId) === String(user.id)) {
      showToast('You cannot start a chat with yourself.', 'error');
      return;
    }
    setStartingChat(true);
    try {
      const res = await api('chat/conversation', {
        method: 'POST',
        body: {
          recipientId: targetProvId,
          ...(primaryServiceId ? { serviceId: primaryServiceId } : {}),
          title: provider?.name || 'Service Enquiry',
        },
      });
      const convId = res?.conversationId || res?.id || res?.bookingId;
      navigate(convId ? `/messages/${convId}` : '/messages');
    } catch (err) {
      showToast(err.message || 'Unable to start chat.', 'error');
    } finally {
      setStartingChat(false);
    }
  };

  const [provider, setProvider] = useState(location.state?.provider || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState('Morning (9 AM - 12 PM)');
  const [bookingNotes, setBookingNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingNotice, setBookingNotice] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [showEnquiry, setShowEnquiry] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`providers/${id}`)
      .then((data) => {
        if (active) setProvider(data);
      })
      .catch((err) => {
        if (active && !provider) setError(err.message || 'Provider profile could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleBook = async (e) => {
    e.preventDefault();
    setBookingNotice('');
    setBookingError('');

    if (!readToken() || !user) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    if (!['customer', 'owner'].includes(user.role)) {
      setBookingError('Please sign in with a customer account to book a service visit.');
      return;
    }

    setSubmitting(true);
    try {
      const cat = provider?.category || provider?.trade || 'Home Service';
      const targetProvId = provider?.userId || provider?.providerId?._id || provider?._id || id;
      const res = await api('bookings', {
        method: 'POST',
        body: {
          bookingType: 'service',
          category: cat,
          serviceCategory: cat,
          providerId: targetProvId,
          scheduledDate: bookingDate || undefined,
          location: user.location || provider?.location || provider?.area || 'Bagalkot',
          message: `Slot: ${bookingSlot}. ${bookingNotes.trim() || 'Doorstep visit request.'}`
        }
      });
      setBookingNotice(res?.message || 'Booking request sent to provider.');
      setBookingNotes('');
      showToast('Booking request sent!', 'success');
    } catch (err) {
      setBookingError(err.message || 'Unable to submit booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !provider) return <SpinnerOverlay label="Loading provider profile…" />;

  if (error || !provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <ErrorBox message={error || 'Provider profile not found.'} />
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-bold text-[#C8102E] hover:underline">
          <ArrowLeft size={16} /> Back to services
        </Link>
      </div>
    );
  }

  const name = provider.name || provider.fullName || 'Verified Provider';
  const category = provider.category || provider.trade || 'Home Service';
  const area = provider.location || provider.area || 'North Karnataka';
  const photo = provider.photo || provider.profilePhoto || provider.providerId?.profileImage?.url || '';
  const servicesList = Array.isArray(provider.services) ? provider.services : [];
  const primaryServiceId = servicesList[0]?._id;

  const isVerified = Boolean(
    provider.verified === true ||
      provider.isVerified === true ||
      provider.verificationStatus === 'verified' ||
      provider.approvalStatus === 'approved' ||
      provider.status === 'approved'
  );

  return (
    <div className="min-h-screen bg-[#FFFAF5] pb-16">
      {showEnquiry && primaryServiceId && (
        <EnquiryModal
          listingId={primaryServiceId}
          listingTitle={`${name} (${category})`}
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
          <span className="text-[#111827] font-semibold truncate">{name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Profile Header Card */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden mb-8">
          <div className="h-24 sm:h-28 bg-[#111827] border-b border-[#E5E7EB]" />
          <div className="px-6 sm:px-8 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-3 mb-5">
              <div className="flex items-end gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 -mt-12 rounded-xl overflow-hidden bg-white border-4 border-white shadow-sm shrink-0">
                  {photo && !imgError ? (
                    <img
                      src={photo}
                      alt={name}
                      width={96}
                      height={96}
                      loading="lazy"
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#FDF2F4] border border-[#E5E7EB] flex items-center justify-center text-2xl font-bold text-[#C8102E]">
                      {name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">{name}</h1>
                    {isVerified && <CheckCircle size={18} className="text-emerald-600 shrink-0" />}
                  </div>
                  <p className="text-xs sm:text-sm text-[#64748B] flex items-center gap-2 mt-1">
                    <span className="font-semibold text-[#C8102E]">{category}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} /> {area}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-end">
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={handleStartChat}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#9E0B22] disabled:opacity-50 transition-colors"
                >
                  <MessageSquare size={14} />
                  {startingChat ? 'Opening Chat…' : 'Chat with Provider'}
                </button>
                {provider.phone && (
                  <a
                    href={`tel:${provider.phone}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                  >
                    <Phone size={14} />
                    {provider.phone}
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-t border-[#E5E7EB] text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center">
                  <Wrench size={16} />
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Experience</span>
                  <b className="text-[#111827]">{provider.experience || 'Not specified'}</b>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Verification</span>
                  <b className={isVerified ? 'text-emerald-700' : 'text-[#64748B]'}>
                    {isVerified ? 'Verified Provider' : 'Pending Review'}
                  </b>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] flex items-center justify-center">
                  <MapPin size={16} />
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Rate / Visit</span>
                  <b className="text-[#111827]">{provider.rate || provider.price || 'Contact for quote'}</b>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
              <h2 className="text-lg font-bold text-[#111827] mb-3">About {name}</h2>
              <p className="text-sm text-[#64748B] leading-relaxed">
                {provider.bio || provider.description || 'Local service professional listed on UK RentServe.'}
              </p>
            </div>

            {servicesList.length > 0 && (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
                <h2 className="text-lg font-bold text-[#111827] mb-3">Published Services</h2>
                <div className="divide-y divide-[#E5E7EB]">
                  {servicesList.map((srv) => (
                    <Link
                      key={srv._id}
                      to={`/services/${srv._id}`}
                      className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1 hover:text-[#C8102E] transition-colors group"
                    >
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-[#111827] group-hover:text-[#C8102E] transition-colors">{srv.title}</h3>
                        <p className="text-xs text-[#4B5563] mt-0.5 line-clamp-1">{srv.description}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-bold text-sm text-[#C8102E] shrink-0 ml-4">
                        {srv.priceRange?.min != null ? rupee(srv.priceRange.min) : (
                          <>
                            <span>View</span>
                            <ChevronRight size={14} />
                          </>
                        )}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {primaryServiceId && (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
                <ReviewSection listingId={primaryServiceId} listingType="service" />
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs">
            <div className="pb-4 border-b border-[#E5E7EB] mb-5">
              <span className="text-[11px] text-[#64748B] font-semibold uppercase tracking-wider block">
                Visiting Charge
              </span>
              <div className="text-2xl font-bold text-[#111827] mt-1">
                {provider.rate || provider.price || 'Contact for quote'}
              </div>
            </div>

            <form onSubmit={handleBook} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Preferred Date
                </label>
                <div className="relative">
                  <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm font-medium text-[#111827] focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Time Slot
                </label>
                <select
                  value={bookingSlot}
                  onChange={(e) => setBookingSlot(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm font-medium text-[#111827] focus:border-[#C8102E]"
                >
                  <option>Morning (9 AM - 12 PM)</option>
                  <option>Afternoon (12 PM - 3 PM)</option>
                  <option>Evening (3 PM - 7 PM)</option>
                  <option>Urgent / Same Day</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Issue Description
                </label>
                <textarea
                  rows={3}
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Describe what needs fixing or installation…"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs sm:text-sm text-[#111827] focus:border-[#C8102E]"
                />
              </div>

              {bookingNotice && <div className="notice success">{bookingNotice}</div>}
              {bookingError && <div className="notice error">{bookingError}</div>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#9E0B22] text-white font-semibold text-xs sm:text-sm transition-colors"
              >
                {submitting ? 'Sending Request…' : 'Book Doorstep Visit'}
              </button>

              {primaryServiceId && (
                <button
                  type="button"
                  onClick={() => setShowEnquiry(true)}
                  className="w-full py-2.5 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#F8FAFC] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageSquare size={15} className="text-[#C8102E]" />
                  Send Direct Enquiry
                </button>
              )}
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
