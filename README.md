# Calculator Backend

Express API backed by MySQL and Sequelize.

## Setup

```bash
npm install
npm run seed:admin
npm run dev
```

The Firebase service account should live at `config/firebase-service-account.json`.

## Main APIs

- `POST /api/mobile/auth/google` verifies a Firebase ID token and creates/updates a user.
- `GET /api/mobile/plans` returns active subscription plans.
- `GET /api/admin/users` lists users with search and subscription filters.
- `POST /api/admin/subscription-plans` creates a subscription plan.
- `PUT /api/admin/subscription-plans/:id` edits a subscription plan.
- `DELETE /api/admin/subscription-plans/:id` deletes a subscription plan.
