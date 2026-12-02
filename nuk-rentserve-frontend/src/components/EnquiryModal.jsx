import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, MessageSquare, Send } from 'lucide-react';
import { api, readToken } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PrimaryBtn } from './ui';

export default function EnquiryModal({ listingId, listingTitle, listingType = 'property', onClose }) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!readToken()) {
      showToast('Please sign in to send an enquiry', 'error');
      onClose();
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }

    if (message.trim().length < 5) {
      setError('Please write at least 5 characters in your enquiry.');
      return;
    }

    setSending(true);
    try {
      await api('enquiries', {
        method: 'POST',
        body: {
          listingId,
          listingType,
          message: message.trim()
        }
      });
      showToast(`Enquiry sent for ${listingTitle}!`, 'success');
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to send enquiry.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Send direct enquiry"
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-soft-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-[#c51d37]" />
            <h3 className="font-bold text-slate-900 text-base">Send Direct Enquiry</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry modal"
            className="w-8 h-8 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-500 mb-4 leading-relaxed">
          Interested in <strong className="text-slate-900">{listingTitle}</strong>? Ask about availability, pricing or schedule details.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <textarea
            rows={4}
            required
            minLength={5}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Hi, I am interested in this listing. Could you share availability and visit timings?"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-[#c51d37] focus:ring-2 focus:ring-[#c51d37]/15"
          />

          {error && <div className="notice error m-0">{error}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <PrimaryBtn type="submit" disabled={sending} className="text-xs py-2.5 px-5">
              <Send size={13} />
              {sending ? 'Sending…' : 'Send Enquiry'}
            </PrimaryBtn>
          </div>
        </form>
      </div>
    </div>
  );
}
