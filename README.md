# BecheDaw Server (`bechedaw-server`)

Modular Express 5 + MongoDB + Stripe backend API for **BecheDaw**, a multi-vendor e-commerce marketplace.

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB (`bechedaw` database)
- **Payments:** Stripe Checkout (`stripe`)
- **Deployment:** Local Node server or Vercel Serverless (`export default app`)

## Folder Structure

```text
app/
├── index.js                         # Entry point (MongoDB connect, Vercel export, local listener)
├── package.json
├── .env.example
└── src/
    ├── app.js                       # Express app setup, middleware, and route mounting
    ├── config/
    │   ├── db.js                    # MongoDB singleton client & collection helpers
    │   └── stripe.js                # Stripe client & currency helpers
    └── modules/
        ├── users/
        │   ├── users.controller.js
        │   └── users.routes.js
        ├── products/
        │   ├── products.controller.js
        │   └── products.routes.js
        ├── reviews/
        │   ├── reviews.controller.js
        │   └── reviews.routes.js
        ├── orders/
        │   ├── orders.controller.js
        │   └── orders.routes.js
        └── payments/
            ├── payments.controller.js
            └── payments.routes.js
```

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=8000
MONGODB_CLIENT=your_mongodb_connection_string
STRIPE_SECRET_KEY=your_stripe_secret_key
CLIENT_URL=http://localhost:3000
```

## Local Development

```bash
npm install
npm run dev
```

Or run in production mode:

```bash
npm start
```

## API Endpoints

### Health
- `GET /` — Returns `"BecheDaw API is running"`

### Users (`/users`)
- `GET /users` — List all users
- `PATCH /users/:id` — Update a user's role (`customer`, `seller`, `admin`)

### Products (`/products`)
- `GET /products` — List products (supports `?sellerEmail=`, `?category=`, `?search=`)
- `GET /products/:id` — Get single product by ID
- `POST /products` — Create a new product
- `PATCH /products/:id` — Update product details, stock, availability, or approval status
- `DELETE /products/:id` — Delete a product

### Reviews (`/products/:id/reviews`)
- `GET /products/:id/reviews` — List reviews for a product
- `POST /products/:id/reviews` — Add a rating & review and update product `ratingAvg` / `reviewCount`

### Orders
- `POST /orders` — Place an order (server-side price calculation, atomic stock decrement, supports `stripe` or `cod`)
- `GET /orders` — List all orders
- `GET /orders/:id` — Get single order by ID
- `GET /my-orders/:buyerEmail` — List orders for a buyer
- `GET /seller-orders/:sellerEmail` — List orders for a seller (optional `?status=`)
- `PATCH /orders/:id` — Update order status (restores product stock when cancelled)
- `DELETE /orders/:id` — Delete an order (restores product stock if not cancelled)

### Payments & Stripe Checkout
- `GET /payments` — List all verified payments
- `GET /payments/:buyerEmail` — List verified payments for a buyer
- `POST /create-checkout-session` — Create a Stripe Checkout session for an `orderId`
- `POST /verify-payment` — Verify a Stripe Checkout session, record payment, and update order status

## Vercel Deployment

1. Set the Vercel **Root Directory** to `app`.
2. Add `MONGODB_CLIENT`, `STRIPE_SECRET_KEY`, and `CLIENT_URL` (your deployed frontend URL) in Vercel Environment Variables.
3. Ensure MongoDB Atlas Network Access allows connections from Vercel.
