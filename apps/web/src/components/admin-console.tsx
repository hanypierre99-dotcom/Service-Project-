'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Edit3, LoaderCircle, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest, promotionApi, reviewApi } from '@/lib/api';
import { SessionToken } from './session-token';

interface Promotion {
  _id: string;
  couponCode: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderAmount: number;
  expiresAt: string;
  usageLimit: number;
  usageCount: number;
  active: boolean;
}

interface Review {
  _id: string;
  restaurantId: string;
  userId: string;
  rating: number;
  comment: string;
  moderationStatus: 'published' | 'hidden';
}

interface Summary { promotionCount: number; activeCount: number; totalRedemptions: number; }
type Tab = 'promotions' | 'reviews';

const emptyForm = { couponCode: '', description: '', discountType: 'percentage' as 'percentage' | 'fixed', discountValue: '', minimumOrderAmount: '', expiresAt: '', usageLimit: '' };

export function AdminConsole() {
  const [tab, setTab] = useState<Tab>('promotions');
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<Summary>({ promotionCount: 0, activeCount: 0, totalRedemptions: 0 });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [promotionData, reviewData, summaryData] = await Promise.all([
        apiRequest<Promotion[]>(`${promotionApi}/admin/promotions`),
        apiRequest<Review[]>(`${reviewApi}/admin/reviews`),
        apiRequest<Summary>(`${promotionApi}/admin/promotions/summary`),
      ]);
      setPromotions(promotionData);
      setReviews(reviewData);
      setSummary(summaryData);
      setError(false);
      setMessage('Dashboard refreshed.');
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Could not load admin data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function startEdit(promotion: Promotion) {
    setEditingId(promotion._id);
    setForm({
      couponCode: promotion.couponCode,
      description: promotion.description,
      discountType: promotion.discountType,
      discountValue: String(promotion.discountValue),
      minimumOrderAmount: String(promotion.minimumOrderAmount),
      expiresAt: new Date(promotion.expiresAt).toISOString().slice(0, 16),
      usageLimit: String(promotion.usageLimit),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function savePromotion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const payload = {
        ...form,
        discountValue: Number(form.discountValue),
        minimumOrderAmount: Number(form.minimumOrderAmount),
        usageLimit: Number(form.usageLimit),
        expiresAt: new Date(form.expiresAt).toISOString(),
      };
      await apiRequest(`${promotionApi}${editingId ? `/${editingId}` : ''}`, {
        method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(payload),
      });
      setForm(emptyForm);
      setEditingId('');
      setMessage(editingId ? 'Promotion updated.' : 'Promotion created.');
      setError(false);
      await load();
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Promotion could not be saved.');
      setLoading(false);
    }
  }

  async function deletePromotion(id: string) {
    if (!window.confirm('Delete this promotion?')) return;
    try {
      await apiRequest(`${promotionApi}/${id}`, { method: 'DELETE' });
      setMessage('Promotion deleted.');
      await load();
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Promotion could not be deleted.');
    }
  }

  async function togglePromotion(promotion: Promotion) {
    try {
      await apiRequest(`${promotionApi}/${promotion._id}/status`, { method: 'PATCH', body: JSON.stringify({ active: !promotion.active }) });
      await load();
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Promotion status could not be changed.');
    }
  }

  async function toggleReview(review: Review) {
    const status = review.moderationStatus === 'published' ? 'hidden' : 'published';
    try {
      await apiRequest(`${reviewApi}/admin/reviews/${review._id}/moderation`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error ? caught.message : 'Review status could not be changed.');
    }
  }

  return (
    <>
      <div className="admin-toolbar"><div><span className="admin-badge"><ShieldCheck size={15} /> Admin workspace</span><p className="admin-hint">All changes are enforced by the service role guards.</p></div><button className="button ghost" type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={15} />Refresh data</button></div>
      <SessionToken />
      {message && <p className={`notice ${error ? 'error' : 'success'}`} role="status">{message}</p>}
      <div className="admin-tabs" role="tablist" aria-label="Admin sections"><button type="button" role="tab" aria-selected={tab === 'promotions'} onClick={() => setTab('promotions')}>Promotions</button><button type="button" role="tab" aria-selected={tab === 'reviews'} onClick={() => setTab('reviews')}>Review moderation</button></div>
      {tab === 'promotions' ? <>
        <div className="stat-grid"><div className="stat"><strong>{summary.promotionCount}</strong><span>Promotions</span></div><div className="stat"><strong>{summary.activeCount}</strong><span>Active</span></div><div className="stat"><strong>{summary.totalRedemptions}</strong><span>Successful redemptions</span></div></div>
        <div className="admin-columns">
          <form className="panel" onSubmit={savePromotion}>
            <p className="eyebrow">Promotion editor</p><h2>{editingId ? 'Edit offer' : 'Create an offer'}</h2>
            <div className="field"><label htmlFor="admin-code">Coupon code</label><input id="admin-code" required maxLength={40} value={form.couponCode} onChange={(event) => setForm({ ...form, couponCode: event.target.value.toUpperCase() })} /></div>
            <div className="field"><label htmlFor="admin-description">Description</label><input id="admin-description" required maxLength={500} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
            <div className="form-row"><div className="field"><label htmlFor="admin-type">Discount type</label><select id="admin-type" value={form.discountType} onChange={(event) => setForm({ ...form, discountType: event.target.value as 'percentage' | 'fixed' })}><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></div><div className="field"><label htmlFor="admin-value">Discount value</label><input id="admin-value" required type="number" min="0.01" step="0.01" value={form.discountValue} onChange={(event) => setForm({ ...form, discountValue: event.target.value })} /></div></div>
            <div className="form-row"><div className="field"><label htmlFor="admin-minimum">Minimum order</label><input id="admin-minimum" required type="number" min="0" step="0.01" value={form.minimumOrderAmount} onChange={(event) => setForm({ ...form, minimumOrderAmount: event.target.value })} /></div><div className="field"><label htmlFor="admin-limit">Usage limit</label><input id="admin-limit" required type="number" min="1" step="1" value={form.usageLimit} onChange={(event) => setForm({ ...form, usageLimit: event.target.value })} /></div></div>
            <div className="field"><label htmlFor="admin-expiry">Expiration date</label><input id="admin-expiry" required type="datetime-local" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} /></div>
            <div className="home-actions"><button className="button" type="submit" disabled={loading}>{loading ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />}{editingId ? 'Save changes' : 'Create promotion'}</button>{editingId && <button className="button ghost" type="button" onClick={() => { setEditingId(''); setForm(emptyForm); }}>Cancel</button>}</div>
          </form>
          <div className="admin-list">{promotions.map((promotion) => <article className="admin-row" key={promotion._id}><div><strong>{promotion.couponCode} · {promotion.discountType === 'percentage' ? `${promotion.discountValue}%` : `$${promotion.discountValue}`}</strong><p>{promotion.description}</p><p>{promotion.usageCount} / {promotion.usageLimit} used · {promotion.active ? 'Active' : 'Inactive'}</p></div><div className="admin-row-actions"><button className="small-button" type="button" onClick={() => startEdit(promotion)} aria-label={`Edit ${promotion.couponCode}`}><Edit3 size={14} /> Edit</button><button className="small-button" type="button" onClick={() => void togglePromotion(promotion)}>{promotion.active ? 'Deactivate' : 'Activate'}</button><button className="small-button" type="button" onClick={() => void deletePromotion(promotion._id)} aria-label={`Delete ${promotion.couponCode}`}><Trash2 size={14} /></button></div></article>)}{!promotions.length && <p className="empty-state">No promotions returned. Connect an admin token and refresh.</p>}</div>
        </div>
      </> : <div className="admin-list">{reviews.map((review) => <article className="admin-row" key={review._id}><div><strong>{review.rating} stars · Restaurant {review.restaurantId}</strong><p>{review.comment}</p><p>{review.moderationStatus === 'published' ? 'Visible to diners' : 'Hidden from diners'}</p></div><div className="admin-row-actions"><button className="small-button" type="button" onClick={() => void toggleReview(review)}>{review.moderationStatus === 'published' ? 'Hide review' : 'Publish review'}</button></div></article>)}{!reviews.length && <p className="empty-state">No reviews returned. Connect an admin token and refresh.</p>}</div>}
    </>
  );
}