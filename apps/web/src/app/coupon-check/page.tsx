import { CouponChecker } from '@/components/coupon-checker';

export default function CouponCheckPage() {
  return <section className="page-shell"><header className="page-top"><p className="eyebrow">Offers, checked</p><h1>Make the code count.</h1><p className="lede">See whether a coupon applies and what it takes off before checkout.</p></header><CouponChecker /></section>;
}