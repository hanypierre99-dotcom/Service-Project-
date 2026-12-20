# DineDash Member 5 Workspace

- Keep `apps/review-service` and `apps/promotion-service` independently deployable and on separate MongoDB databases.
- Preserve the shared-team boundary: Auth, API Gateway, Order, Cart, Delivery, and Restaurant services are external integrations.
- Match the API and webhook contracts in `README.md`; coordinate contract changes with the owning teammate before editing callers.
- Never commit `.env` files, database credentials, JWT signing secrets, or webhook secrets.
- Run the relevant workspace build after changing a service or frontend app.