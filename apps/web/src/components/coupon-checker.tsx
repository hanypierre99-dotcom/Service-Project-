'use client';

import { FormEvent, useState } from 'react';
import { BadgePercent, LoaderCircle } from 'lucide-react';
import { apiRequest, promotionApi } from '@/lib/api';
import { SessionToken } from './session-token';

interface CouponResult {
  valid: boolean;
  couponCode: string;
  discountAmount: number;
  totalAfterDiscount: number;
}

export function CouponChecker() {
  const [couponCode, setCouponCode] = useState('');
  const [orderAmount, setOrderAmount] = useState('');
  const [result, setResult] = useState<CouponResult | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setResult(null);
    try {
      const data = await apiRequest<CouponResult>(`${promotionApi}/validate`, {
        method: 'POST', body: JSON.stringify({ couponCode, orderAmount: Number(orderAmount) }),
      });
      setResult(data);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Coupon could not be checked.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="two-column">
      <form className="panel" onSubmit={validate}>
        <p className="eyebrow">Before you place the order</p>
        <h2>Check your code.</h2>
        <SessionToken />
        <div className="field"><label htmlFor="coupon-code">Coupon code</label><input id="coupon-code" required value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} placeholder="e.g. FIRSTBITE" /></div>
        <div className="field"><label htmlFor="order-amount">Order subtotal</label><input id="order-amount" required type="number" min="0" step="0.01" value={orderAmount} onChange={(event) => setOrderAmount(event.target.value)} placeholder="0.00" /></div>
        <button className="button" type="submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <BadgePercent size={17} />}Check and apply</button>
        {result && <div className="coupon-result" role="status"><p className="eyebrow">Code applied</p><strong>{result.couponCode}</strong><div><span>Discount</span><b>-${result.discountAmount.toFixed(2)}</b></div><div><span>New subtotal</span><b>${result.totalAfterDiscount.toFixed(2)}</b></div></div>}
        {message && <p className="notice error" role="alert">{message}</p>}
      </form>
      <aside className="coupon-aside"><span className="coupon-stamp"><BadgePercent size={30} /></span><p className="eyebrow">A small win</p><h2>More room for dessert.</h2><p>Check the minimum spend and expiry before you order. The Order Service confirms a successful redemption through a signed webhook.</p></aside>
    </div>
  );
}