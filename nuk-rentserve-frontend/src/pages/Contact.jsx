import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, Mail, MessageSquare, ShieldCheck, ArrowRight } from 'lucide-react';
import { api, readToken, readUser } from '../services/api';
import { useToast } from '../context/ToastContext';

const SUPPORT_TOPICS = [
  { value: 'account', label: 'Account and login' },
  { value: 'application', label: 'Provider or driver approval' },
  { value: 'booking', label: 'Rental or service booking' },
  { value: 'payment', label: 'Payment or fare enquiry' },
  { value: 'technical', label: 'Technical issue' },
  { value: 'other', label: 'Other' }
];

export default function Contact() {
  const user = readUser();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email?.startsWith('phone_') ? '' : (user?.email || ''),
    category: 'booking',
    subject: '',
    message: ''
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      if (readToken() && user && ['customer', 'owner', 'provider'].includes(user.role)) {
        const res = await api('support', {
          method: 'POST',
          body: {
            subject: form.subject.trim() || 'Customer Support Request',
            category: form.category,
            message: form.message.trim()
          }
        });
        setSuccess(res?.message || 'Your support ticket has been submitted to the UK RentServe team.');
        setForm((f) => ({ ...f, subject: '', message: '' }));
        showToast('Support ticket submitted!', 'success');
      } else {
        const recipient = import.meta.env.VITE_SUPPORT_EMAIL || 'grievance@nukrentserve.com';
        const subject = encodeURIComponent(`[UK RentServe] ${form.subject || form.category}`);
        const body = encodeURIComponent(
          `Name: ${form.name}\nEmail: ${form.email}\nTopic: ${form.category}\n\n${form.message}`
        );
        window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
        setSuccess(`Your email app should open with a message addressed to ${recipient}.`);
      }
    } catch (err) {
      setError(err.message || 'Unable to submit your support request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fffdfb] pb-16">
      <section className="bg-gradient-to-br from-[#fff3ef] via-[#fff8f6] to-[#fffdfb] border-b border-rose-100 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="eyebrow">WE'RE HERE TO HELP</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 mt-2 mb-3 tracking-tight">
            Let&apos;s get you <span className="text-[#c51d37]">pointed the right way.</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            Questions about a rental listing, service booking, mobile app download, or provider/driver verification? Reach out to the UK RentServe support desk.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-5 bg-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-rose-300">
                UK RentServe Support
              </span>
              <h2 className="text-2xl font-extrabold text-white mt-1.5 mb-2">
                How can we help?
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Signed-in customers, owners, and providers can submit support tickets directly to our team. Visitors can also email our grievance &amp; help desk.
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-800 text-xs sm:text-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck size={18} className="text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <b className="block text-white">Account &amp; OTP Verification</b>
                  <span className="text-slate-400">Help with registration, mobile OTP login, or password recovery.</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MessageSquare size={18} className="text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <b className="block text-white">Bookings &amp; Transport Trips</b>
                  <span className="text-slate-400">Support for rental requests, service visits, and driver dispatches.</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail size={18} className="text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <b className="block text-white">Direct Grievance Desk</b>
                  <a href="mailto:grievance@nukrentserve.com" className="text-rose-300 underline">
                    grievance@nukrentserve.com
                  </a>
                </div>
              </div>
            </div>

            <Link
              to="/rentals"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#c51d37] text-xs sm:text-sm font-bold hover:bg-rose-50 transition-colors"
            >
              Explore Marketplace
              <ArrowRight size={15} />
            </Link>
          </aside>

          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <HelpCircle size={18} className="text-[#c51d37]" />
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {readToken() ? 'Submit a Support Ticket' : 'Contact Support'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mb-6">
              {readToken()
                ? 'Your ticket is saved directly to your UK RentServe account for administrator review.'
                : 'Sign in for tracked support tickets, or prepare an email below.'}
            </p>

            <form className="form-stack" onSubmit={submit}>
              {!readToken() && (
                <div className="form-two">
                  <label>
                    Your Name
                    <input
                      required
                      minLength={2}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Full name"
                    />
                  </label>
                  <label>
                    Email Address
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                    />
                  </label>
                </div>
              )}

              <div className="form-two">
                <label>
                  Category
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {SUPPORT_TOPICS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Subject
                  <input
                    required
                    minLength={3}
                    maxLength={160}
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Brief summary of your issue"
                  />
                </label>
              </div>

              <label>
                How can we help?
                <textarea
                  required
                  minLength={10}
                  maxLength={3000}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us what happened and include booking/listing details if relevant…"
                />
              </label>

              {error && <div className="notice error" role="alert">{error}</div>}
              {success && <div className="notice success" role="status">{success}</div>}

              <button className="btn btn-full" disabled={busy}>
                {busy ? 'Sending…' : readToken() ? 'Submit Support Ticket' : 'Prepare Support Email'}
              </button>

              <p className="text-xs text-slate-400 m-0">
                Do not include passwords, one-time codes, or sensitive identity documents in support messages.
              </p>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
