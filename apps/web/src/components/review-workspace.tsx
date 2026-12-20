'use client';

import { FormEvent, useState } from 'react';
import { LoaderCircle, Send, Trash2 } from 'lucide-react';
import { apiRequest, reviewApi } from '@/lib/api';
import { SessionToken } from './session-token';

export function ReviewWorkspace() {
  const [restaurantId, setRestaurantId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [reviewId, setReviewId] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError(false);
    try {
      const editing = Boolean(reviewId.trim());
      const payload = editing ? { rating: Number(rating), comment } : {
        restaurantId: restaurantId.trim(), orderId: orderId.trim(), rating: Number(rating), comment,
      };
      await apiRequest(`${reviewApi}${editing ? `/${encodeURIComponent(reviewId.trim())}` : ''}`, {
        method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload),
      });
      setMessage(editing ? 'Review updated.' : 'Review submitted. Thanks for sharing your table.');
      setComment('');
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Review could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!reviewId.trim()) return;
    setBusy(true);
    setMessage('');
    setError(false);
    try {
      await apiRequest(`${reviewApi}/${encodeURIComponent(reviewId.trim())}`, { method: 'DELETE' });
      setMessage('Review deleted.');
      setReviewId('');
      setComment('');
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Review could not be deleted.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="two-column">
      <form className="panel" onSubmit={submit}>
        <p className="eyebrow">Your table, your words</p>
        <h2>{reviewId ? 'Edit your review' : 'Leave a review'}</h2>
        <SessionToken />
        <div className="field"><label htmlFor="review-id">Review ID <span className="field-hint">(fill this in to edit or delete)</span></label><input id="review-id" value={reviewId} onChange={(event) => setReviewId(event.target.value)} placeholder="Optional for a new review" /></div>
        {!reviewId && <div className="form-row"><div className="field"><label htmlFor="restaurant-id">Restaurant ID</label><input id="restaurant-id" required={!reviewId} value={restaurantId} onChange={(event) => setRestaurantId(event.target.value)} placeholder="From your order" /></div><div className="field"><label htmlFor="order-id">Completed order ID</label><input id="order-id" required={!reviewId} value={orderId} onChange={(event) => setOrderId(event.target.value)} placeholder="Order ID" /></div></div>}
        <div className="field"><label htmlFor="rating">Your rating</label><select id="rating" value={rating} onChange={(event) => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score} {score === 1 ? 'star' : 'stars'}</option>)}</select></div>
        <div className="field"><label htmlFor="comment">What was worth remembering?</label><textarea id="comment" required minLength={1} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Tell diners about the food, service, or atmosphere." /></div>
        <div className="home-actions"><button className="button" type="submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />}{reviewId ? 'Save changes' : 'Submit review'}</button>{reviewId && <button className="button danger" type="button" disabled={busy} onClick={remove}><Trash2 size={16} />Delete review</button>}</div>
        {message && <p className={`notice ${error ? 'error' : 'success'}`} role="status">{message}</p>}
      </form>
      <aside className="review-aside">
        <div className="quote-panel"><span className="stars">★★★★★</span><p className="display">The best recommendation is the one you can trust.</p><small>One review can make someone else&apos;s night.</small></div>
        <div className="aside-note"><strong>Order verification</strong><p>Reviews are accepted only after the Order Service sends a signed <code>order.completed</code> webhook for your order.</p></div>
      </aside>
    </div>
  );
}