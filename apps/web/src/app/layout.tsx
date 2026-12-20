import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Utensils } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'DineDash | Good food, good people',
  description: 'Restaurant reviews and dining offers from DineDash.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link className="brand" href="/" aria-label="DineDash home"><span className="brand-mark"><Utensils size={19} /></span><span>DineDash</span></Link>
          <nav className="main-nav" aria-label="Main navigation">
            <Link href="/promotions">Offers</Link>
            <Link href="/promotions/how-it-works">How it works</Link>
            <Link href="/reviews">Write a review</Link>
            <Link href="/admin">Admin</Link>
          </nav>
          <Link className="nav-action" href="/coupon-check">Use a code <ArrowUpRight size={15} /></Link>
        </header>
        <main>{children}</main>
        <footer className="site-footer"><span>DineDash</span><span>Made for the table.</span><span>Member 5 service demo</span></footer>
      </body>
    </html>
  );
}