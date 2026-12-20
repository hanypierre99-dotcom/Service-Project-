import Link from 'next/link';
import { ArrowRight, BadgePercent, MessageSquareText, Star } from 'lucide-react';
import Image from 'next/image';

export default function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow">A little more flavor in your day</p>
          <h1>Good food.<br /><em>Good people.</em></h1>
          <p className="lede">Find your next favorite table, hear from the people who know it, and save a little on the way.</p>
          <div className="home-actions"><Link className="button" href="/promotions">Browse today&apos;s offers <ArrowRight size={17} /></Link><Link className="text-link" href="/reviews">Leave a review</Link></div>
        </div>
        <aside className="hero-note"><strong>From first bite to last-mile</strong>Local restaurant reviews and delivery offers, all gathered around the meal.</aside>
        <div className="hero-visual"><Image src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=85" width={600} height={600} priority unoptimized alt="A colorful table-ready bowl with fresh greens and vegetables" /></div>
      </section>
      <section className="section">
        <div className="section-heading"><div><p className="eyebrow">Your DineDash table</p><h2>Make every order count.</h2></div></div>
        <div className="feature-grid">
          <Link className="feature-tile" href="/restaurants/demo/reviews"><span className="tile-icon"><Star size={18} /></span><div><h3>Know before you go</h3><p>Browse recent restaurant reviews and honest ratings from diners.</p></div></Link>
          <Link className="feature-tile" href="/promotions"><span className="tile-icon"><BadgePercent size={18} /></span><div><h3>A good deal, served</h3><p>Find active coupon codes and see the details before checkout.</p></div></Link>
          <Link className="feature-tile" href="/reviews"><span className="tile-icon"><MessageSquareText size={18} /></span><div><h3>Share the good stuff</h3><p>Write a review after your completed order and help someone choose.</p></div></Link>
        </div>
      </section>
    </>
  );
}