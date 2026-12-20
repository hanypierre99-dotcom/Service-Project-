import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export const dynamic = 'force-static';

export default function HowPromotionsWorkPage() {
  return (
    <section className="page-shell">
      <div className="how-layout">
        <header className="how-copy"><p className="eyebrow">The fine print, made friendly</p><h1>Good offers should be simple.</h1><p className="lede">A quick guide to using DineDash coupons with confidence.</p><Link className="button" href="/promotions">See current offers <ArrowRight size={16} /></Link></header>
        <div className="how-list">
          <article className="how-item"><span>01</span><div><h2>Choose your code</h2><p>Browse active offers and note the coupon code. Each promotion shows its discount, minimum order, and expiry date.</p></div></article>
          <article className="how-item"><span>02</span><div><h2>Check the basket</h2><p>Enter the code and your subtotal at checkout. DineDash checks its active status, expiration, usage limit, and minimum spend.</p></div></article>
          <article className="how-item"><span>03</span><div><h2>See the saving</h2><p>Percentage discounts are calculated from the subtotal. Fixed discounts cannot reduce the order below zero; totals are rounded to cents.</p></div></article>
          <article className="how-item"><span>04</span><div><h2>Place the order</h2><p>Once the Order Service confirms the coupon was redeemed, a signed event updates the promotion usage count exactly once.</p></div></article>
        </div>
      </div>
    </section>
  );
}