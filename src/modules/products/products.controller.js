import { ObjectId } from 'mongodb'
import { getCollections } from '../../config/db.js'

export async function createProduct(req, res) {
    const data = req.body
    const product = {
        ...data,
        price: Number(data.price) || 0,
        originalPrice: data.originalPrice ? Number(data.originalPrice) : null,
        stock: Number(data.stock ?? 1),
        approvalStatus: data.approvalStatus || 'pending',
        isAvailable: data.isAvailable ?? true,
        createdAt: new Date(),
    }
    const { productCollection } = await getCollections()
    const result = await productCollection.insertOne(product)
    res.send(result)
}

export async function getProducts(req, res) {
    const { sellerEmail, category, search } = req.query
    const query = {}

    if (sellerEmail) query.sellerEmail = sellerEmail
    if (category && category !== 'All') query.category = category
    if (search) {
        query.$or = [
            { title: { $regex: search, $options: 'i' } },
            { category: { $regex: search, $options: 'i' } },
            { brand: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
        ]
    }

    const { productCollection } = await getCollections()
    const result = await productCollection.find(query).sort({ createdAt: -1 }).toArray()
    res.send(result)
}

export async function getProductById(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid product id' })
    }
    const { productCollection } = await getCollections()
    const result = await productCollection.findOne({ _id: new ObjectId(id) })
    if (!result) {
        return res.status(404).send({ message: 'Product not found' })
    }
    res.send(result)
}

export async function updateProduct(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid product id' })
    }
    const { _id, ...data } = req.body
    if (data.price !== undefined) data.price = Number(data.price)
    if (data.originalPrice !== undefined) {
        data.originalPrice = data.originalPrice ? Number(data.originalPrice) : null
    }
    if (data.stock !== undefined) data.stock = Number(data.stock)

    const { productCollection } = await getCollections()
    const result = await productCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: data }
    )
    res.json(result)
}

export async function deleteProduct(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid product id' })
    }
    const { productCollection } = await getCollections()
    const result = await productCollection.deleteOne({ _id: new ObjectId(id) })
    res.send(result)
}
