import { ObjectId } from 'mongodb'
import { getCollections } from '../../config/db.js'
import { CLIENT_URL, stripe, toCents } from '../../config/stripe.js'

async function getPayableOrder(orderId) {
    if (!orderId || !ObjectId.isValid(orderId)) return { error: [400, 'Invalid order id'] }
    const { orderCollection } = await getCollections()
    const order = await orderCollection.findOne({ _id: new ObjectId(orderId) })
    if (!order) return { error: [404, 'Order not found'] }
    if (order.paymentStatus === 'paid' || order.status === 'completed') {
        return { error: [409, 'This order is already paid.'] }
    }
    if (order.status === 'cancelled') {
        return { error: [409, 'This order was cancelled.'] }
    }
    const amount = order.totalPrice ?? order.price
    if (!toCents(amount)) return { error: [400, 'Order has no valid price.'] }
    return { order, amount }
}

export async function getAllPayments(req, res) {
    const { paymentCollection } = await getCollections()
    const result = await paymentCollection.find().sort({ paidAt: -1 }).toArray()
    res.send(result)
}

export async function getPaymentsByBuyer(req, res) {
    const { paymentCollection } = await getCollections()
    const result = await paymentCollection
        .find({ buyerEmail: req.params.buyerEmail })
        .sort({ paidAt: -1 })
        .toArray()
    res.send(result)
}

export async function createCheckoutSession(req, res) {
    if (!stripe) {
        return res.status(500).send({ message: 'Stripe is not configured on the server.' })
    }

    const { orderId } = req.body
    const { order, amount, error } = await getPayableOrder(orderId)
    if (error) return res.status(error[0]).send({ message: error[1] })

    try {
        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            allowed_payment_method_types: ['card'],
            line_items: [
                {
                    quantity: 1,
                    price_data: {
                        currency: 'usd',
                        unit_amount: toCents(amount),
                        product_data: {
                            name: `${order.title || 'BecheDaw order'}${order.quantity > 1 ? ` (x${order.quantity})` : ''}`,
                        },
                    },
                },
            ],
            success_url: `${CLIENT_URL}/dashboard/customer/orders/payment/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${CLIENT_URL}/dashboard/customer/orders/payment/${orderId}?canceled=1`,
            metadata: { orderId },
            payment_intent_data: { metadata: { orderId } },
        })
        res.send({ url: session.url, sessionId: session.id })
    } catch (err) {
        console.error('Stripe checkout session failed:', err.message)
        res
            .status(502)
            .send({ message: 'Could not start Stripe checkout. Please try again.' })
    }
}

export async function verifyPayment(req, res) {
    if (!stripe) {
        return res.status(500).send({ message: 'Stripe is not configured on the server.' })
    }

    const { sessionId } = req.body
    if (!sessionId) return res.status(400).send({ message: 'sessionId is required' })

    let session
    try {
        session = await stripe.checkout.sessions.retrieve(sessionId)
    } catch {
        return res.status(404).send({ message: 'Stripe checkout session not found.' })
    }

    if (session.payment_status !== 'paid') {
        return res.status(402).send({ message: 'Payment has not completed on Stripe yet.' })
    }

    const orderId = session.metadata?.orderId
    if (!orderId || !ObjectId.isValid(orderId)) {
        return res.status(400).send({ message: 'Session has no valid order.' })
    }

    const { paymentCollection, orderCollection } = await getCollections()
    const existing = await paymentCollection.findOne({ stripeCheckoutSessionId: sessionId })
    if (existing) {
        return res.send({
            acknowledged: true,
            paymentId: existing._id,
            amount: existing.amount,
            status: 'paid',
        })
    }

    const order = await orderCollection.findOne({ _id: new ObjectId(orderId) })
    if (!order) return res.status(404).send({ message: 'Order not found' })
    if (order.paymentStatus === 'paid' || order.status === 'completed') {
        return res.status(409).send({ message: 'This order is already paid.' })
    }
    if (order.status === 'cancelled') {
        return res.status(409).send({ message: 'This order was cancelled.' })
    }

    const expectedAmount = order.totalPrice ?? order.price
    if (session.amount_total !== toCents(expectedAmount)) {
        return res
            .status(400)
            .send({ message: 'Paid amount does not match the order total.' })
    }

    const payment = {
        orderId,
        productId: order.productId,
        title: order.title,
        quantity: order.quantity || 1,
        amount: expectedAmount,
        currency: 'USD',
        method: 'stripe',
        stripeCheckoutSessionId: session.id,
        stripePaymentIntentId: session.payment_intent || null,
        buyerEmail: order.buyerEmail,
        sellerEmail: order.sellerEmail,
        status: 'paid',
        paidAt: new Date(),
    }

    const paymentResult = await paymentCollection.insertOne(payment)

    await orderCollection.updateOne(
        { _id: new ObjectId(orderId) },
        {
            $set: {
                paymentStatus: 'paid',
                status: order.status === 'pending' ? 'processing' : order.status,
                paymentId: paymentResult.insertedId,
                paidAt: payment.paidAt,
            },
        }
    )

    res.send({
        acknowledged: true,
        paymentId: paymentResult.insertedId,
        amount: payment.amount,
        status: 'paid',
    })
}
