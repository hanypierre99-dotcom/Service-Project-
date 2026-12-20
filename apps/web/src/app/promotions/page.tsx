import Link from 'next/link';
import { ArrowRight, BadgePercent } from 'lucide-react';
import { promotionServerApi, serverGet } from '@/lib/server-api';

export const revalidate = 300;

interface Promotion {
  _id: string;
  couponCode: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderAmount: number;
  expiresAt: string;
}

export default async function PromotionsPage() {
  const promotions = await serverGet<Promotion[]>(promotionServerApi, 300);
  return (
    <section className="page-shell">
      <header className="page-top"><p className="eyebrow">Good things, for less</p><h1>Offers on the table.</h1><p className="lede">A live selection of active DineDash offers. This page refreshes in the background every five minutes.</p></header>
      {promotions?.length ? <div className="offer-grid">{promotions.map((promotion) => <article className="offer-card" key={promotion._id}><span className="offer-value">{promotion.discountType === 'percentage' ? `${promotion.discountValue}% off` : `$${promotion.discountValue.toFixed(2)} off`}</span><h2>{promotion.description}</h2><p>Minimum order ${promotion.minimumOrderAmount.toFixed(2)} · Ends {new Date(promotion.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p><div className="offer-code">{promotion.couponCode}</div></article>)}</div> : <div className="empty-offers"><BadgePercent size={27} /><h2>{promotions ? 'No active offers right now.' : 'Offers are taking a short break.'}</h2><p>{promotions ? 'Check back soon for something good.' : 'Promotion Service is not responding. Please try again later.'}</p></div>}
      <div className="offer-footer"><span>Found a code?</span><Link className="text-link" href="/coupon-check">Check your savings <ArrowRight size={15} /></Link><Link className="text-link" href="/promotions/how-it-works">Offer details</Link></div>
    </section>
  );
}