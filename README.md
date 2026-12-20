# DineDash Member 5

Member 5 owns two independent NestJS services and the user-facing pages for restaurant reviews and promotions:

- `apps/review-service`: ReviewsDB, verified-order reviews, restaurant ratings, moderation, and order/delivery webhooks.
- `apps/promotion-service`: PromotionsDB, coupon administration and validation, discount calculation, and redemption webhooks.
- `apps/web`: Next.js pages for reviews, coupons, promotions, and administration. The shared team API Gateway and Authentication Service remain external.

## Local Setup

Requirements: Node.js 20 or newer, npm, and MongoDB Atlas access. Create two Atlas databases/users or use one Atlas cluster with separate database names. No credentials or real secrets belong in source control.

1. Install dependencies from the workspace root: `npm install` (on Windows PowerShell, `npm.cmd install`).
2. Copy each app's `.env.example` to `.env` in that app folder. Set the Atlas URIs and replace the example secret values with local secrets shared with your team. Do not commit the resulting `.env` files.
3. Configure `JWT_SECRET` to match the shared Authentication Service signing secret and `WEBHOOK_SECRET` to match the event senders. Tokens must expose `sub` or `userId` and either `role` or `roles` claims. Role names are case-insensitive (`customer`, `admin`, and `service`). This implementation assumes a shared HMAC JWT secret; coordinate before adapting to a public-key JWT setup.
4. Start each application in its own terminal from the workspace root:

   ```powershell
   npm.cmd run dev:reviews
   npm.cmd run dev:promotions
   npm.cmd run dev:web
   ```

The services listen on ports 3101 and 3102 by default. The Next.js site uses port 3000. Set `PORT` per service if your machine already uses those ports.

## NestJS Building Blocks

| Building block | Where it is used | Purpose |
| --- | --- | --- |
| Module | `ReviewsModule`, `PromotionsModule` | Groups controllers, providers, and Mongoose models into deployable feature boundaries. |
| Controller | `ReviewsController`, `PromotionsController` | Maps REST and webhook routes to application operations and status codes. |
| Service | `ReviewsService`, `PromotionsService` | Enforces eligibility, ownership, moderation, discount, expiry, and redemption rules. |
| DTO | `src/*/dto` in each service | Defines the accepted request shape and field constraints. |
| Pipe | Global `ValidationPipe` in each `src/main.ts` | Transforms values, rejects invalid fields, and strips no unexpected input (`forbidNonWhitelisted`). |
| Interceptor | `LoggingInterceptor` | Logs request method, path, and elapsed time without logging credentials or bodies. |
| Guard | JWT, roles, and webhook-signature guards | Checks user identity, role authorization, or event authenticity before controller execution. |
| Mongoose schema | `src/*/schemas` | Defines persisted documents, timestamps, indexes, and database constraints. |

## Rendering Methods

- **CSR**: `/reviews` submits, edits, and deletes reviews; `/coupon-check` validates and applies a coupon. The browser calls the service APIs with a token from the shared Auth Service.
- **SSR**: `/restaurants/[restaurantId]/reviews` fetches current reviews and the rating summary per request (`force-dynamic`) so diners see current restaurant data.
- **SSG**: `/promotions/how-it-works` is static content (`force-static`) because its guidance does not depend on live records.
- **ISR**: `/promotions` is generated and revalidated every 300 seconds, keeping the offers fast while periodically refreshing active promotions.

## API Gateway Contracts

Both services include their suggested gateway prefix as a Nest global prefix. Configure the Gateway to forward these paths and preserve the `Authorization` and `x-dinedash-signature` headers. The Gateway must not parse and re-serialize signed webhook JSON before forwarding it; HMAC verification uses the exact raw body bytes.

### Review Service

Base URL: `http://localhost:3101/api/reviews`

| Method and path | Request | Auth / role | Result |
| --- | --- | --- | --- |
| `GET /restaurants/{restaurantId}/reviews` | None | Public | Published reviews, newest first. |
| `GET /restaurants/{restaurantId}/rating` | None | Public | `{ "restaurantId": "r-12", "averageRating": 4.5, "reviewCount": 2 }`. |
| `POST /` | `{ "restaurantId": "r-12", "orderId": "o-81", "rating": 5, "comment": "Fresh and quick." }` | Customer or admin JWT | `201` with the created review and timestamps. Requires an eligible completed order. |
| `PATCH /{reviewId}` | `{ "rating": 4, "comment": "Updated note." }` | Customer or admin JWT | `200` with the updated review. Customers can change only their own review. |
| `DELETE /{reviewId}` | None | Customer or admin JWT | `204`; customers can remove only their own review. |
| `GET /admin/reviews` | None | Admin JWT | All reviews for moderation. |
| `PATCH /admin/reviews/{reviewId}/moderation` | `{ "status": "hidden" }` or `{ "status": "published" }` | Admin JWT | Updated review visibility. |
| `POST /webhooks/events` | Order or delivery event payload below | HMAC signature | `202` with `{ "duplicate": false }`; event retries return `{ "duplicate": true }`. |

### Promotion Service

Base URL: `http://localhost:3102/api/promotions`

| Method and path | Request | Auth / role | Result |
| --- | --- | --- | --- |
| `GET /` | None | Public | Active, unexpired promotions that remain within their usage limits. |
| `POST /validate` | `{ "couponCode": "FIRSTBITE", "orderAmount": 42.50 }` | Customer/admin JWT or `service` JWT | `{ "valid": true, "couponCode": "FIRSTBITE", "discountAmount": 8.5, "totalAfterDiscount": 34 }`. |
| `POST /` | Promotion body below | Admin JWT | `201` with the created promotion. |
| `GET /admin/promotions` | None | Admin JWT | All promotions, including inactive and expired. |
| `GET /admin/promotions/summary` | None | Admin JWT | Counts plus all promotion records. |
| `PATCH /{promotionId}` | Any editable promotion fields | Admin JWT | Updated promotion. |
| `PATCH /{promotionId}/status` | `{ "active": false }` | Admin JWT | Updated active status. |
| `DELETE /{promotionId}` | None | Admin JWT | `204`. |
| `POST /webhooks/events` | Redemption event below | HMAC signature | `202` with duplicate status and, on first receipt, new usage count. |

Promotion create example:

```json
{
  "couponCode": "FIRSTBITE",
  "description": "A little off your first order",
  "discountType": "percentage",
  "discountValue": 20,
  "minimumOrderAmount": 25,
  "expiresAt": "2027-01-31T23:59:59.000Z",
  "usageLimit": 500,
  "active": true
}
```

Error conventions: `400` DTO/input validation, `401` missing/invalid JWT or webhook signature, `403` wrong role or review ownership, `404` missing review/promotion/coupon, `409` duplicate review or rejected redemption event, `422` expired/inactive/exhausted coupon or minimum-spend failure, and `502` unavailable Restaurant Service. Nest returns a JSON `message` field for exceptions.

## Webhook Contracts

Send compact JSON with a unique, stable `eventId`. Sign the exact UTF-8 request body with HMAC-SHA256 using `WEBHOOK_SECRET`, then send `x-dinedash-signature: sha256=<64 lowercase hex characters>`. Each service rejects missing or invalid signatures. Webhook event IDs are persisted for duplicate handling; the Promotion Service commits the event record and usage increment in one MongoDB transaction, so Atlas must be a replica set (Atlas clusters satisfy this).

Order Service to Review Service:

```json
{
  "eventId": "evt-order-481",
  "eventType": "order.completed",
  "data": { "orderId": "o-81", "userId": "u-24", "restaurantId": "r-12" }
}
```

Delivery Service to Review Service uses the same payload shape with `eventType: "delivery.completed"`. An order completion marks the order eligible; delivery completion is recorded as a separate state signal. Review creation still requires the order ID, user ID, and restaurant ID to match.

Order Service to Promotion Service after successful coupon use:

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

The event ID must be stable across retries. The confirmed-redemption handler counts a previously accepted order even if its coupon expires or is deactivated before the event arrives; future validation is then blocked. Coupon validation checks active status, expiration, minimum order amount, and usage limit. A validation call does not reserve a use, so a high-concurrency production checkout may need a separate reservation/expiration contract with the Order Service.

## Team Integration

- **Member 3, Order/Cart**: call `POST {PROMOTION_API_URL}/validate` during checkout. After the order uses a coupon, send `promotion.redeemed`. On order completion, send `order.completed` to the Review Service. Use an authenticated service JWT for validation or a customer JWT.
- **Member 4, Delivery**: send `delivery.completed` to the Review Service when delivery reaches its completed state.
- **Member 1, Restaurant**: the Review Service optionally checks `GET {RESTAURANT_SERVICE_URL}/restaurants/{restaurantId}` before accepting a new review. A `404` rejects the review; other non-2xx results surface as `502`. Leave the URL unset only for isolated development without the Restaurant Service.
- **Shared Auth Service**: issue JWTs with a stable user identifier (`sub` or `userId`) and a role claim (`role` or `roles`). The frontend token field stores the shared token in browser local storage under `dinedash_access_token`; replace this simple demo control with the team's standard login/session integration when that contract is available.
- **Shared API Gateway**: proxy the base prefixes unchanged, preserve auth/signature headers, and configure allowed browser origins through service `CORS_ORIGIN`.

Webhooks are asynchronous HTTP messages pushed by a producer to a receiver. They differ from WebSockets (persistent bidirectional connection), SSE (persistent server-to-browser one-way stream), short polling (client repeats requests at fixed intervals), and long polling (server holds each request until an update or timeout, then the client repeats). For these service events, webhooks avoid continuous client connections and fit Order/Delivery-to-Review and Order-to-Promotion notifications.

## Postman

Import `docs/DineDash-Member5.postman_collection.json`. Set collection/environment variables for the local service bases, a customer JWT, an admin JWT, a `service` JWT if required, IDs, and the webhook secret. Keep real credentials in a private Postman environment, never in the collection export. The step-by-step cases and expected outcomes are in `docs/postman-tests.md`.

For signed events, the collection pre-request script computes the HMAC from the raw body and adds the signature header. Do not send sample webhook events through a Gateway that rewrites JSON bytes.

## Deployment

The root [`render.yaml`](render.yaml) is a Render Blueprint for the three Member 5 apps. It uses npm workspaces from the repository root and defines separate public web services for Review, Promotion, and Next.js. The Next.js app is a Node web service, not a static export, so SSR and ISR remain enabled.

### Member 5 deployment

1. Push this repository to a Git provider connected to Render, then create a Blueprint from the repository and select `render.yaml`.
2. In MongoDB Atlas, create `ReviewsDB` and `PromotionsDB` as separate databases. Use separate database users with least privilege. Ensure the Atlas network access list permits the Render services; prefer a restricted allow-list where your plan and egress setup permit it.
3. During the initial Blueprint setup, provide `REVIEWS_MONGODB_URI`, `PROMOTIONS_MONGODB_URI`, both services' `JWT_SECRET` and `WEBHOOK_SECRET`, and `CORS_ORIGIN` values. Enter secrets directly in Render's prompt/dashboard; never commit them or put them in `NEXT_PUBLIC_*` variables. Both JWT values must match the shared Authentication Service signing configuration. Webhook secrets must match the event senders.
4. Deploy the three services. Render assigns each a public HTTPS URL. The Nest services listen on Render's injected `PORT`; do not hardcode a production port.
5. Configure the shared API Gateway owner to route `/api/reviews/*` and `/api/promotions/*` to the corresponding service URLs, preserving `Authorization`, webhook signature headers, and signed raw webhook bodies.
6. Set the four frontend URL variables on `dinedash-web` to the gateway URLs, for example `https://<gateway-host>/api/reviews` and `https://<gateway-host>/api/promotions`. Use the same values for `NEXT_PUBLIC_*` browser calls and server-only SSR/ISR calls unless the hosting network provides private service URLs. Redeploy the frontend after changing these values because `NEXT_PUBLIC_*` values are embedded at build time.
7. Set each Nest service's `CORS_ORIGIN` to the exact deployed frontend origin, such as `https://dinedash-web.onrender.com`. If the gateway handles browser CORS, coordinate this value with that configuration.
8. Configure the Order and Delivery owners' webhook senders to call the deployed webhook paths through the agreed gateway route (or the direct service URL if the Gateway owner directs that). Retries must reuse the same event ID. Preserve the raw JSON body for HMAC verification.
9. Run the Postman collection against the deployed Gateway URLs. Verify public reads, customer/admin authorization, a successful review after `order.completed`, a successful coupon redemption, and duplicate webhook behavior. Confirm all services show healthy/live status and keep their URLs available for the discussion.

The Blueprint uses Render's `free` plan to avoid silently choosing a paid plan. Free web services may spin down while idle, so open each URL and allow it to wake before the discussion; choose an always-on plan if the rubric requires uninterrupted response time. Render prompts for `sync: false` values only when initially creating the Blueprint. Add or rotate secrets later through the service settings, not by putting them in YAML.

### Team-wide deployment requirement

This Blueprint intentionally deploys only Member 5's Review Service, Promotion Service, and frontend. It does not contain the team's API Gateway, Authentication Service, or other members' microservices, and it does not create MongoDB Atlas accounts/databases. Each owning teammate must deploy their own component and share its public URL with the team. The Gateway and Auth owners must coordinate route forwarding and the shared JWT secret with the service owners. The assignment is deployment-complete only when every required team component has a reachable online URL and the frontend uses the deployed Gateway.

### Other hosts

If deploying the frontend on Vercel instead, select `apps/web` as the application root, retain the root npm lockfile/workspace installation as supported by Vercel's monorepo setup, use `npm run build --workspace @dinedash/web`, and set the same four frontend URL variables in Vercel's environment settings. Deploy the Nest services separately on Render/Railway/Fly or another Node host with the workspace-root build/start commands below.

Workspace build/start commands:

```powershell
npm.cmd ci
npm.cmd run build:reviews
npm.cmd run start --workspace @dinedash/review-service
npm.cmd run build:promotions
npm.cmd run start --workspace @dinedash/promotion-service
npm.cmd run build:web
npm.cmd run start --workspace @dinedash/web
```

## Run Builds

```powershell
npm.cmd run build:reviews
npm.cmd run build:promotions
npm.cmd run build:web
```