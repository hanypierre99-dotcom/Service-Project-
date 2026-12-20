import { notFound } from 'next/navigation';
import { Star } from 'lucide-react';
import { reviewServerApi, serverGet } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

interface ReviewItem {
  _id: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface RatingSummary {
  restaurantId: string;
  averageRating: number;
  reviewCount: number;
}

export default async function RestaurantReviewsPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  if (!restaurantId) notFound();
  const base = `${reviewServerApi}/restaurants/${encodeURIComponent(restaurantId)}`;
  const [reviews, summary] = await Promise.all([
    serverGet<ReviewItem[]>(`${base}/reviews`),
    serverGet<RatingSummary>(`${base}/rating`),
  ]);

  return (
    <section className="page-shell">
      <header className="page-top"><p className="eyebrow">From the DineDash table</p><h1>Restaurant reviews</h1><p className="lede">A fresh read on restaurant {restaurantId}.</p></header>
      <div className="review-summary"><div><p className="eyebrow">Average diner rating</p><div className="review-score">{summary?.averageRating?.toFixed(1) ?? '—'}</div></div><div><div className="stars" aria-label={`${summary?.averageRating ?? 0} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={19} fill={index < Math.round(summary?.averageRating ?? 0) ? 'currentColor' : 'none'} />)}</div><p>{summary?.reviewCount ?? 0} published {summary?.reviewCount === 1 ? 'review' : 'reviews'}</p></div></div>
      {!reviews && <p className="notice">Review Service is not responding. Check its URL and availability.</p>}
      {reviews?.length ? <div className="review-list">{reviews.map((review) => <article className="review-item" key={review._id}><div className="review-meta"><span className="stars">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time></div><p>{review.comment}</p></article>)}</div> : reviews ? <p className="empty-state">No published reviews yet. Your first visit can set the tone.</p> : null}
    </section>
  );
}