import Stripe from 'stripe'

export const stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null

export const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000'

export const toCents = (dollars) => Math.round(Number(dollars) * 100)
