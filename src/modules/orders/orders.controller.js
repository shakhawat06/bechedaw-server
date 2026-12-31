import { ObjectId } from 'mongodb'
import { getCollections } from '../../config/db.js'

const ALLOWED_STATUSES = [
    'pending',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'completed',
]

export async function createOrder(req, res) {
    const data = req.body
    const quantity = Math.max(1, Number(data.quantity) || 1)
    const paymentMethod = data.paymentMethod === 'cod' ? 'cod' : 'stripe'

    if (!data.productId || !ObjectId.isValid(data.productId)) {
        return res.status(400).send({ message: 'Valid productId is required' })
    }

    const { productCollection, orderCollection } = await getCollections()
    const product = await productCollection.findOne({ _id: new ObjectId(data.productId) })
    if (!product) {
        return res.status(404).send({ message: 'Product not found' })
    }
    if (product.approvalStatus !== 'approved' || product.isAvailable === false) {
        return res.status(400).send({ message: 'This product is currently unavailable' })
    }

    if (typeof product.stock === 'number') {
        const stockUpdate = await productCollection.updateOne(
            { _id: new ObjectId(data.productId), stock: { $gte: quantity } },
            { $inc: { stock: -quantity } }
        )
        if (stockUpdate.modifiedCount === 0) {
            return res.status(400).send({ message: 'Not enough stock available' })
        }
    }

    // Always compute price server-side from the product record
    const unitPrice = Number(product.price) || 0
    const order = {
        productId: data.productId,
        title: product.title,
        image: product.image,
        sellerEmail: product.sellerEmail,
        buyerName: data.buyerName,
        buyerEmail: data.buyerEmail,
        shippingAddress: data.shippingAddress,
        phone: data.phone,
        quantity,
        price: unitPrice,
        totalPrice: Number((unitPrice * quantity).toFixed(2)),
        paymentMethod,
        status: 'pending',
        paymentStatus: paymentMethod === 'cod' ? 'cod' : 'unpaid',
        createdAt: new Date(),
    }

    const result = await orderCollection.insertOne(order)
    res.send(result)
}

export async function getAllOrders(req, res) {
    const { orderCollection } = await getCollections()
    const result = await orderCollection.find().sort({ _id: -1 }).toArray()
    res.send(result)
}

export async function getOrderById(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid order id' })
    }
    const { orderCollection } = await getCollections()
    const result = await orderCollection.findOne({ _id: new ObjectId(id) })
    if (!result) {
        return res.status(404).send({ message: 'Order not found' })
    }
    res.send(result)
}

export async function getOrdersByBuyer(req, res) {
    const { buyerEmail } = req.params
    const { orderCollection } = await getCollections()
    const result = await orderCollection.find({ buyerEmail }).sort({ _id: -1 }).toArray()
    res.send(result)
}

export async function getOrdersBySeller(req, res) {
    const { sellerEmail } = req.params
    const { status } = req.query
    const query = { sellerEmail }
    if (status) {
        query.status = status
    }
    const { orderCollection } = await getCollections()
    const result = await orderCollection.find(query).sort({ _id: -1 }).toArray()
    res.send(result)
}

export async function updateOrderStatus(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid order id' })
    }
    const { status } = req.body
    if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).send({ message: 'Invalid order status' })
    }

    const { orderCollection, productCollection } = await getCollections()
    const existing = await orderCollection.findOne({ _id: new ObjectId(id) })
    if (!existing) {
        return res.status(404).send({ message: 'Order not found' })
    }

    if (
        status === 'cancelled' &&
        existing.status !== 'cancelled' &&
        existing.productId &&
        ObjectId.isValid(existing.productId)
    ) {
        await productCollection.updateOne(
            { _id: new ObjectId(existing.productId) },
            { $inc: { stock: Number(existing.quantity) || 1 } }
        )
    }

    const result = await orderCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status } }
    )
    res.send(result)
}

export async function deleteOrder(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid order id' })
    }
    const { orderCollection, productCollection } = await getCollections()
    const existing = await orderCollection.findOne({ _id: new ObjectId(id) })
    if (
        existing &&
        existing.status !== 'cancelled' &&
        existing.productId &&
        ObjectId.isValid(existing.productId)
    ) {
        await productCollection.updateOne(
            { _id: new ObjectId(existing.productId) },
            { $inc: { stock: Number(existing.quantity) || 1 } }
        )
    }
    const result = await orderCollection.deleteOne({ _id: new ObjectId(id) })
    res.send(result)
}
