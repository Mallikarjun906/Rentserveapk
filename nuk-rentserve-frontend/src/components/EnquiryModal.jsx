import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { X, MessageSquare, Send } from 'lucide-react';
import { api, readToken } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PrimaryBtn } from './ui';
import { EDITORIAL_EASE } from './MotionPrimitives';

export default function EnquiryModal({ listingId, listingTitle, listingType = 'property', onClose }) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const previousFocusRef = useRef(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [onClose]);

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
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
    >
      <m.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
        className="bg-white border border-[#E5E7EB] rounded-xl max-w-md w-full p-6 shadow-hover"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-[#C8102E]" />
            <h2 id="enquiry-modal-title" className="font-semibold text-[#111827] text-base">Send Direct Enquiry</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry modal"
            className="w-8 h-8 rounded-lg text-[#4B5563] hover:bg-[#F8FAFC] hover:text-[#111827] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#4B5563] mb-4 leading-relaxed">
          Interested in <strong className="text-[#111827]">{listingTitle}</strong>? Ask about availability, pricing or schedule details.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <textarea
            rows={4}
            required
            autoFocus
            minLength={5}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Hi, I am interested in this listing. Could you share availability and visit timings?"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[#111827] text-sm focus:border-[#C8102E]"
          />

          {error && <div className="notice error m-0">{error}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#4B5563] hover:bg-[#FFFAF5] rounded-lg border border-[#E5E7EB]"
            >
              Cancel
            </button>
            <PrimaryBtn type="submit" disabled={sending} className="text-xs py-2.5 px-5">
              <Send size={13} />
              {sending ? 'Sending…' : 'Send Enquiry'}
            </PrimaryBtn>
          </div>
        </form>
      </m.div>
    </m.div>
  );
}
