import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageCircle, Send } from 'lucide-react';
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

  const isObjectId = typeof listingId === 'string' && /^[a-f\d]{24}$/i.test(listingId);

  const loadReviews = useCallback(async () => {
    if (!isObjectId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api('reviews', { query: { listingId, listingType } });
      setReviews(unwrapItems(data));
    } catch {
      setReviews([]);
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
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <MessageCircle size={20} className="text-[#c51d37]" />
          Verified Reviews ({reviews.length})
        </h2>
      </div>

      {user?.role === 'customer' ? (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 mb-6"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Leave a Review
          </div>

          <div className="flex items-center gap-1.5 mb-3">
            <span className="text-xs text-slate-500 mr-1">Your rating:</span>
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
                  className={star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                />
              </button>
            ))}
            <span className="text-xs font-bold text-amber-600 ml-1.5">{rating} / 5</span>
          </div>

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your real experience with this listing or provider..."
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#c51d37] mb-3"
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
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 mb-6 flex items-center justify-between gap-3 flex-wrap">
          <span>
            {user
              ? 'Customer accounts can submit verified reviews after using a listing.'
              : 'Sign in with a customer account to leave a review.'}
          </span>
          {!user && (
            <Link to="/login" className="text-[#c51d37] font-bold hover:underline">
              Sign in →
            </Link>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-500">Loading reviews…</p>
      ) : reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r._id}
              className="bg-white border border-slate-200/80 p-4 rounded-2xl"
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-[#fff0f2] text-[#c51d37] text-xs font-extrabold flex items-center justify-center">
                    {r.reviewerId?.name?.[0] || 'U'}
                  </div>
                  <div>
                    <b className="text-xs sm:text-sm text-slate-900 block leading-tight">
                      {r.reviewerId?.name || 'Verified Customer'}
                    </b>
                    {r.createdAt && (
                      <span className="text-[11px] text-slate-400">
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
                      className={i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}
                    />
                  ))}
                </div>
              </div>
              {r.comment && (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2 pl-9">
                  {r.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">No reviews posted yet for this listing.</p>
      )}
    </div>
  );
}
