'use client';

import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, CircleAlert, LoaderCircle, Pencil, Send, Star, Trash2 } from 'lucide-react';
import { apiRequest, reviewApi } from '@/lib/api';

interface ReviewRecord {
  _id: string;
  userId: string;
  restaurantId: string;
  orderId: string;
  rating: number;
  comment: string;
  moderationStatus: 'published' | 'hidden';
  createdAt: string;
}

type SessionState = 'required' | 'signed-in' | 'expired';

function readTokenIdentity(token: string): { userId: string | null; expired: boolean } {
  try {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) return { userId: null, expired: false };
    const payload = JSON.parse(window.atob(encodedPayload.replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: string; userId?: string; exp?: number };
    return {
      userId: payload.sub ?? payload.userId ?? null,
      expired: typeof payload.exp === 'number' && payload.exp <= Date.now() / 1000,
    };
  } catch {
    return { userId: null, expired: false };
  }
}

function StarRating({ value, onChange }: { value: number; onChange: (rating: number) => void }) {
  const [hovered, setHovered] = useState(0);
  const labels = ['Very Poor', 'Poor', 'Average', 'Good', 'Excellent'];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next = value;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(5, value + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(1, value - 1);
    else if (event.key === 'Home') next = 1;
    else if (event.key === 'End') next = 5;
    else return;
    event.preventDefault();
    onChange(next);
    (event.currentTarget.querySelector(`[data-rating="${next}"]`) as HTMLButtonElement | null)?.focus();
  }

  return (
    <div className="rating-control">
      <div className="rating-stars" role="radiogroup" aria-label="Your rating" onKeyDown={handleKeyDown} onMouseLeave={() => setHovered(0)}>
        {labels.map((label, index) => {
          const rating = index + 1;
          const highlighted = hovered ? rating <= hovered : rating <= value;
          return <button key={rating} className={`rating-star${highlighted ? ' is-selected' : ''}`} type="button" role="radio" aria-checked={value === rating} aria-label={`${rating} ${rating === 1 ? 'star' : 'stars'}, ${label}`} tabIndex={value === rating ? 0 : -1} data-rating={rating} onMouseEnter={() => setHovered(rating)} onFocus={() => setHovered(rating)} onBlur={() => setHovered(0)} onClick={() => onChange(rating)}><Star size={30} fill={highlighted ? 'currentColor' : 'none'} strokeWidth={1.8} /></button>;
        })}
      </div>
      <p className="rating-description" aria-live="polite">{value} {value === 1 ? 'star' : 'stars'} · {labels[value - 1]}</p>
    </div>
  );
}

export function ReviewWorkspace() {
  const [restaurantId, setRestaurantId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState('');
  const [sessionState, setSessionState] = useState<SessionState>('required');
  const [userId, setUserId] = useState<string | null>(null);
  const [ownReviews, setOwnReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsVersion, setReviewsVersion] = useState(0);

  useEffect(() => {
    const storedToken = window.localStorage.getItem('dinedash_access_token') ?? '';
    const identity = readTokenIdentity(storedToken);
    setToken(storedToken);
    setUserId(identity.userId);
    setSessionState(!storedToken || !identity.userId ? 'required' : identity.expired ? 'expired' : 'signed-in');
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadOwnReviews() {
      if (!restaurantId || !userId || sessionState !== 'signed-in') {
        setOwnReviews([]);
        return;
      }
      setReviewsLoading(true);
      try {
        const response = await fetch(`${reviewApi}/restaurants/${encodeURIComponent(restaurantId)}/reviews`, { cache: 'no-store' });
        if (response.status === 401) setSessionState('expired');
        if (!response.ok) throw new Error('Your reviews could not be loaded. Try again shortly.');
        const reviews = await response.json() as ReviewRecord[];
        if (!cancelled) setOwnReviews(reviews.filter((review) => review.userId === userId));
      } catch (caught) {
        if (!cancelled) {
          setError(true);
          setMessage(caught instanceof Error ? caught.message : 'Your reviews could not be loaded.');
        }
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    }
    void loadOwnReviews();
    return () => { cancelled = true; };
  }, [restaurantId, userId, sessionState, reviewsVersion]);

  function startEdit(review: ReviewRecord) {
    setReviewId(review._id);
    setRestaurantId(review.restaurantId);
    setOrderId(review.orderId);
    setRating(review.rating);
    setComment(review.comment);
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setReviewId(null);
    setRating(5);
    setComment('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || sessionState !== 'signed-in' || (!reviewId && (!restaurantId.trim() || !orderId.trim())) || !comment.trim() || comment.length > 2000) return;
    setBusy(true);
    setMessage('');
    setError(false);
    try {
      const editing = Boolean(reviewId);
      const payload = editing ? { rating, comment: comment.trim() } : {
        restaurantId: restaurantId.trim(), orderId: orderId.trim(), rating, comment: comment.trim(),
      };
      await apiRequest(`${reviewApi}${editing ? `/${encodeURIComponent(reviewId as string)}` : ''}`, {
        method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload),
      });
      setMessage(editing ? 'Review updated.' : 'Review submitted. Thanks for sharing your table.');
      resetForm();
      setReviewsVersion((version) => version + 1);
    } catch (caught) {
      setError(true);
      const failure = caught instanceof Error ? caught.message : 'Review could not be saved.';
      const authFailure = failure.includes('(401)') || /invalid or expired bearer token|bearer token is required/i.test(failure);
      if (authFailure) setSessionState('expired');
      setMessage(authFailure ? 'Your session has expired. Sign in again to continue.' : failure);
    } finally {
      setBusy(false);
    }
  }

  async function remove(review: ReviewRecord) {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    setBusy(true);
    setMessage('');
    setError(false);
    try {
      await apiRequest(`${reviewApi}/${encodeURIComponent(review._id)}`, { method: 'DELETE' });
      setMessage('Review deleted.');
      setOwnReviews((current) => current.filter((item) => item._id !== review._id));
      if (reviewId === review._id) resetForm();
    } catch (caught) {
      setError(true);
      const failure = caught instanceof Error ? caught.message : 'Review could not be deleted.';
      const authFailure = failure.includes('(401)') || /invalid or expired bearer token|bearer token is required/i.test(failure);
      if (authFailure) setSessionState('expired');
      setMessage(authFailure ? 'Your session has expired. Sign in again to continue.' : failure);
    } finally {
      setBusy(false);
    }
  }

  const canSubmit = Boolean(token && sessionState === 'signed-in' && (reviewId || (restaurantId.trim() && orderId.trim())) && comment.trim() && comment.length <= 2000 && !busy);
  const sessionLabel = sessionState === 'signed-in' ? 'Signed in' : sessionState === 'expired' ? 'Session expired' : 'Sign-in required';

  return (
    <div className="review-workspace">
      <section className="review-compose panel" aria-labelledby="review-form-title">
        <div className="review-compose-heading"><div><p className="eyebrow">Your table, your words</p><h2 id="review-form-title">{reviewId ? 'Edit your review' : 'Leave a review'}</h2></div><span className={`session-status is-${sessionState}`}><span aria-hidden="true" />{sessionLabel}</span></div>
        <div className="review-selection">
          <label htmlFor="completed-order-select">Select a completed order</label>
          <div className="selection-placeholder"><select id="completed-order-select" disabled value="" aria-describedby="selection-help"><option value="">Eligible completed orders will appear here</option></select><ChevronDown size={17} aria-hidden="true" /></div>
          <p id="selection-help" className="field-help">Only completed orders from your account can be reviewed.</p>
        </div>

        {reviewId && <div className="selected-context"><span>Editing a review for</span><strong>Restaurant {restaurantId || 'selected above'}</strong><button className="text-button" type="button" onClick={resetForm}>Cancel edit</button></div>}
        <form onSubmit={submit} noValidate>
          <fieldset className="rating-field" aria-label="Review rating"><legend>Your rating</legend><StarRating value={rating} onChange={setRating} /></fieldset>
          <div className="field review-comment-field"><label htmlFor="review-comment">Your review</label><textarea id="review-comment" required minLength={1} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What stood out about the food, service, or atmosphere?" aria-describedby="comment-counter" /><div className="comment-footer"><span id="comment-counter">{comment.length} / 2,000 characters</span>{comment.length > 0 && !comment.trim() && <span className="field-error">Add a few words before submitting.</span>}</div></div>
          <div className="review-submit-row"><button className="button" type="submit" disabled={!canSubmit}>{busy ? <LoaderCircle size={17} className="spin" /> : reviewId ? <CheckCircle2 size={17} /> : <Send size={17} />}{busy ? 'Saving review' : reviewId ? 'Save changes' : 'Submit review'}</button>{!token && <span className="submit-hint">Sign in to submit a review.</span>}{token && sessionState === 'expired' && <span className="submit-hint">Your session expired. Sign in again.</span>}</div>
        </form>
        {message && <p className={`notice ${error ? 'error' : 'success'}`} role={error ? 'alert' : 'status'}>{error ? <CircleAlert size={16} /> : <CheckCircle2 size={16} />}{message}</p>}
      </section>

      <section className="customer-reviews" aria-labelledby="customer-reviews-title">
        <div className="section-heading"><div><p className="eyebrow">Your contributions</p><h2 id="customer-reviews-title">Your reviews</h2></div>{restaurantId && <span className="review-scope">For this restaurant</span>}</div>
        {!restaurantId ? <div className="review-list-empty"><p>Your reviews will appear here when you select an eligible order.</p></div> : sessionState !== 'signed-in' ? <div className="review-list-empty"><p>Sign in to see and manage your reviews.</p></div> : reviewsLoading ? <div className="review-card-skeleton" aria-label="Loading your reviews"><span /><span /><span /></div> : ownReviews.length ? <div className="customer-review-grid">{ownReviews.map((review) => <article className="customer-review-card" key={review._id}><div className="customer-review-top"><div><p className="eyebrow">Restaurant {review.restaurantId}</p><div className="review-card-stars" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={16} fill={index < review.rating ? 'currentColor' : 'none'} />)}</div></div><span className={`moderation-state is-${review.moderationStatus}`}>{review.moderationStatus === 'published' ? 'Published' : 'Under review'}</span></div><p className="customer-review-comment">{review.comment}</p><div className="customer-review-meta"><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time>{review.orderId && <span className="verified-order"><CheckCircle2 size={14} />Verified order</span>}</div><div className="customer-review-actions"><button className="small-button" type="button" onClick={() => startEdit(review)} disabled={busy}><Pencil size={14} />Edit</button><button className="small-button review-delete-button" type="button" onClick={() => void remove(review)} disabled={busy}><Trash2 size={14} />Delete</button></div></article>)}</div> : <div className="review-list-empty"><p>You have not reviewed this restaurant yet.</p></div>}
        <p className="review-list-limitation">Only published reviews for the selected restaurant are available through the current API. Hidden and reviews for other restaurants cannot be listed here yet.</p>
      </section>
    </div>
  );
}