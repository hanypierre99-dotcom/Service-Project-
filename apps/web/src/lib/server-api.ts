export async function serverGet<T>(url: string, revalidate?: number): Promise<T | null> {
  try {
    const response = await fetch(url, revalidate === undefined ? { cache: 'no-store' } : { next: { revalidate } });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

export const reviewServerApi = process.env.REVIEW_API_URL ?? process.env.NEXT_PUBLIC_REVIEW_API_URL ?? 'http://localhost:3101/api/reviews';
export const promotionServerApi = process.env.PROMOTION_API_URL ?? process.env.NEXT_PUBLIC_PROMOTION_API_URL ?? 'http://localhost:3102/api/promotions';