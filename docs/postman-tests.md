# Postman Test Plan

Import the accompanying collection and create a private Postman environment with:

| Variable | Example / source |
| --- | --- |
| `reviewBase` | `http://localhost:3101/api/reviews` |
| `promotionBase` | `http://localhost:3102/api/promotions` |
| `customerToken` | A valid shared-Auth JWT for a customer |
| `adminToken` | A valid shared-Auth JWT with the `admin` role |
| `serviceToken` | Optional shared-Auth JWT with the `service` role |
| `webhookSecret` | Same secret as both Nest services' `WEBHOOK_SECRET` |
| `restaurantId`, `orderId`, `userId` | Existing IDs from team services, or isolated test IDs |
| `reviewId`, `promotionId`, `couponCode` | Set from created response or the collection's test scripts |

Never export real tokens or secrets in a shared Postman collection. Start both Nest services and configure their Atlas URIs before testing. For restaurant lookup integration, set `RESTAURANT_SERVICE_URL` to a testable Restaurant Service base URL.

## Review Flow

1. **Unauthenticated create**: `POST {{reviewBase}}` with a valid-looking review body and no Authorization header. Expected `401`.
2. **Invalid rating**: Set `rating` to `0`, `6`, or `4.5` and send with a customer token. Expected `400` from the global ValidationPipe; no review is created.
3. **Order completion webhook**: Send `POST {{reviewBase}}/webhooks/events` with the signed payload below. Expected `202` and `{ "duplicate": false }`.
4. **Create eligible review**: Send `POST {{reviewBase}}` with matching `userId`, `restaurantId`, and `orderId` context (the user comes from the JWT). Expected `201`, with generated `_id`, timestamps, and `moderationStatus: "published"`.
5. **Duplicate review**: Repeat the same review for that same user/order. Expected `409`; the unique `(userId, orderId)` index prevents a second review.
6. **Browse**: `GET {{reviewBase}}/restaurants/{{restaurantId}}/reviews` returns published reviews. `GET {{reviewBase}}/restaurants/{{restaurantId}}/rating` returns the average and count. Expected average is the arithmetic mean rounded to two decimals.
7. **Edit own review**: `PATCH {{reviewBase}}/{{reviewId}}` with `{ "rating": 4, "comment": "Updated." }`. Expected `200`, changed fields, and a new `updatedAt`.
8. **Edit someone else's review**: Repeat with a different customer's token. Expected `403`.
9. **Delete own review**: `DELETE {{reviewBase}}/{{reviewId}}`. Expected `204`; repeating returns `404`.
10. **Moderation**: With `adminToken`, `GET {{reviewBase}}/admin/reviews`, then `PATCH {{reviewBase}}/admin/reviews/{{reviewId}}/moderation` with `{ "status": "hidden" }`. Expected `200`; the review disappears from public list/rating. A customer attempting the admin path receives `403`.

## Review Webhooks and Order/Delivery Integration

Order Service sends an event only after the order reaches its completed state. Delivery Service may send its event before or after it; a delivery event alone does not grant eligibility. Use unique event IDs and replay the identical event to test idempotency.

```json
{
  "eventId": "evt-order-481",
  "eventType": "order.completed",
  "data": { "orderId": "o-81", "userId": "u-24", "restaurantId": "r-12" }
}
```

Expected cases:

- No signature header, wrong secret, or malformed signature: `401`.
- Valid first `order.completed`: `202`, `duplicate: false`; matching customer can now submit a review.
- Same event ID and payload again: `202`, `duplicate: true`; no second event record or eligibility side effect.
- `delivery.completed` with a valid unique event ID: `202`; it updates delivery state but a review still requires matching `order.completed` eligibility.
- Review with a different user, restaurant, or order ID: `403`.
- If `RESTAURANT_SERVICE_URL` is configured, an unknown restaurant response of `404` causes review creation to return `404`; an unavailable service returns `502`.

For `delivery.completed`, change the payload's event ID and type to:

```json
{
  "eventId": "evt-delivery-481",
  "eventType": "delivery.completed",
  "data": { "orderId": "o-81", "userId": "u-24", "restaurantId": "r-12" }
}
```

## Promotions and Coupon Validation

1. **Browse**: `GET {{promotionBase}}`. Expected only active, unexpired promotions below their usage limits.
2. **Create**: With `adminToken`, `POST {{promotionBase}}` using the create example in the root README. Expected `201`; code is normalized to uppercase.
3. **Duplicate code**: Create a second record with the same code in any letter case. Expected `409`.
4. **Invalid percentage**: Create/update a percentage discount above 100. Expected `400`; the existing promotion remains unchanged after a failed update.
5. **Valid percentage coupon**: `POST {{promotionBase}}/validate` with a customer/service token and `{ "couponCode": "FIRSTBITE", "orderAmount": 42.5 }`. For a 20% discount, expected discount `8.5` and new subtotal `34`.
6. **Fixed coupon**: For a fixed `$10` coupon and `$6` subtotal, expected discount `$6` and total `$0`; discount never exceeds the subtotal.
7. **Unknown code**: Expected `404`.
8. **Expired coupon**: Admin-create a coupon whose `expiresAt` is in the past, then validate it. Expected `422`.
9. **Below minimum**: Use a valid coupon with an amount below `minimumOrderAmount`. Expected `422`.
10. **Inactive coupon**: Admin `PATCH {{promotionBase}}/{{promotionId}}/status` with `{ "active": false }`, then validate. Expected `422`.
11. **Usage limit**: Create a coupon with `usageLimit: 1`, confirm one redemption below, then validate it again. Expected `422`.
12. **Unauthorized administration**: Create/update/delete or call admin summary without a token. Expected `401`; use a customer token and expected `403`.
13. **Admin CRUD/statistics**: `GET {{promotionBase}}/admin/promotions`, `GET {{promotionBase}}/admin/promotions/summary`, edit with `PATCH {{promotionBase}}/{{promotionId}}`, deactivate/reactivate, then `DELETE`. Expected `200` for reads/updates, accurate usage totals, and `204` for delete.

## Redemption Webhook and Order Service Integration

Order/Cart calls `/validate` during checkout. After successful order placement, Order Service sends this confirmation to `POST {{promotionBase}}/webhooks/events`:

```json
{
  "eventId": "evt-promo-915",
  "eventType": "promotion.redeemed",
  "data": {
    "couponCode": "FIRSTBITE",
    "orderId": "o-81",
    "userId": "u-24",
    "discountAmount": 8.5
  }
}
```

- First valid event: `202`, `duplicate: false`, `usageCount` increases by one.
- Repeat with the same event ID: `202`, `duplicate: true`; count does not increase again.
- Invalid signature or event shape: `401` or `400` respectively.
- Unknown coupon: `409`; no usage count change.
- Verify `usageCount` through the admin listing or summary.

Postman pre-request scripts sign the exact raw body. If you send through the API Gateway, configure it to preserve the raw JSON bytes and forward `x-dinedash-signature` unchanged. The Promotion Service uses MongoDB transactions, so use Atlas or a local replica-set MongoDB when exercising redemption events.