export const reviewApi = process.env.NEXT_PUBLIC_REVIEW_API_URL ?? 'http://localhost:3101/api/reviews';
export const promotionApi = process.env.NEXT_PUBLIC_PROMOTION_API_URL ?? 'http://localhost:3102/api/promotions';

export function getAccessToken(): string {
  return window.localStorage.getItem('dinedash_access_token') ?? '';
}

export async function apiRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(url, { ...init, headers });
  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    const message = payload?.message;
    throw new Error(Array.isArray(message) ? message.join(', ') : message ?? `Request failed (${response.status})`);
  }
  return payload as T;
}