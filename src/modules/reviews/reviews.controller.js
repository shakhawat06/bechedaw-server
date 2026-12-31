import { ObjectId } from 'mongodb'
import { getCollections } from '../../config/db.js'

export async function getProductReviews(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid product id' })
    }
    const { reviewCollection } = await getCollections()
    const reviews = await reviewCollection
        .find({ productId: id })
        .sort({ createdAt: -1 })
        .toArray()
    res.send(reviews)
}

export async function createProductReview(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid product id' })
    }
    const { buyerName, buyerEmail, rating, comment } = req.body
    const numericRating = Math.min(5, Math.max(1, Number(rating) || 5))
    if (!buyerEmail || !comment?.trim()) {
        return res
            .status(400)
            .send({ message: 'Buyer email and review comment are required.' })
    }

    const { reviewCollection, productCollection } = await getCollections()
    const review = {
        productId: id,
        buyerName: buyerName || 'Buyer',
        buyerEmail,
        rating: numericRating,
        comment: comment.trim(),
        createdAt: new Date(),
    }
    const result = await reviewCollection.insertOne(review)

    const allReviews = await reviewCollection.find({ productId: id }).toArray()
    const reviewCount = allReviews.length
    const ratingAvg =
        reviewCount > 0
            ? Number(
                  (
                      allReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
                      reviewCount
                  ).toFixed(1)
              )
            : 0

    await productCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { ratingAvg, reviewCount } }
    )

    res.send({
        ...result,
        review: { ...review, _id: result.insertedId },
        ratingAvg,
        reviewCount,
    })
}
