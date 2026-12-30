import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageCircle, Send, ArrowRight } from 'lucide-react';
import { api, readUser, readToken, unwrapItems } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PrimaryBtn } from './ui';

export default function ReviewSection({ listingId, listingType = 'property' }) {
  const user = readUser();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  const isObjectId = typeof listingId === 'string' && /^[a-f\d]{24}$/i.test(listingId);

  const loadReviews = useCallback(async () => {
    if (!isObjectId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const data = await api('reviews', { query: { listingId, listingType } });
      setReviews(unwrapItems(data));
    } catch (err) {
      setReviews([]);
      setLoadError(err.message || 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [listingId, listingType, isObjectId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!readToken() || !user) {
      showToast('Please sign in with a customer account to post a review.', 'error');
      return;
    }
    if (!isObjectId) {
      setError('Reviews can only be submitted for published database listings.');
      return;
    }
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      await api('reviews', {
        method: 'POST',
        body: {
          listingId,
          listingType,
          rating,
          comment: comment.trim()
        }
      });
      setComment('');
      showToast('Review published successfully!', 'success');
      await loadReviews();
    } catch (err) {
      setError(err.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-2">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 className="text-xl font-bold text-[#111827] flex items-center gap-2">
          <MessageCircle size={20} className="text-[#C8102E]" />
          Reviews ({reviews.length})
        </h2>
      </div>

      {user?.role === 'customer' ? (
        <form
          onSubmit={handleSubmit}
          className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl p-4 sm:p-5 mb-6"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-[#111827] mb-2">
            Leave a Review
          </div>

          <div className="flex items-center gap-1.5 mb-3">
            <span className="text-xs text-[#4B5563] mr-1">Your rating:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} out of 5`}
                className="p-0.5 transition-transform hover:scale-110"
              >
                <Star
                  size={18}
                  className={star <= rating ? 'fill-[#F4B400] text-[#F4B400]' : 'text-slate-300'}
                />
              </button>
            ))}
            <span className="text-xs font-semibold text-[#111827] ml-1.5">{rating} / 5</span>
          </div>

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your real experience with this listing or provider..."
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E5E7EB] bg-white text-[#111827] focus:border-[#C8102E] mb-3"
          />

          {error && <div className="notice error mb-3">{error}</div>}

          <div className="flex justify-end">
            <PrimaryBtn type="submit" disabled={submitting} className="text-xs py-2 px-4">
              <Send size={13} />
              {submitting ? 'Submitting…' : 'Post Review'}
            </PrimaryBtn>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#4B5563] mb-6 flex items-center justify-between gap-3 flex-wrap">
          <span>
            {user
              ? 'Customer accounts can submit reviews after using a listing.'
              : 'Sign in with a customer account to leave a review.'}
          </span>
          {!user && (
            <Link to="/login" className="inline-flex items-center gap-1 text-[#C8102E] font-semibold hover:underline">
              <span>Sign in</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>
      )}

      {loadError && <div className="notice error mb-3">{loadError}</div>}

      {loading ? (
        <p className="text-xs text-[#4B5563]">Loading reviews…</p>
      ) : reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r._id}
              className="bg-white border border-[#E5E7EB] p-4 rounded-xl"
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#FDF2F4] text-[#C8102E] text-xs font-bold flex items-center justify-center">
                    {r.reviewerId?.name?.[0] || 'U'}
                  </div>
                  <div>
                    <b className="text-xs sm:text-sm text-[#111827] block leading-tight">
                      {r.reviewerId?.name || 'Customer'}
                    </b>
                    {r.createdAt && (
                      <span className="text-[11px] text-[#4B5563]">
                        {new Date(r.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={13}
                      className={i < r.rating ? 'fill-[#F4B400] text-[#F4B400]' : 'text-slate-200'}
                    />
                  ))}
                </div>
              </div>
              {r.comment && (
                <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed mt-2 pl-9">
                  {r.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : !loadError ? (
        <p className="text-xs text-[#4B5563]">No reviews posted yet for this listing.</p>
      ) : null}
    </div>
  );
}
