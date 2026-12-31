import { ObjectId } from 'mongodb'
import { getCollections } from '../../config/db.js'

export async function getAllUsers(req, res) {
    const { userCollection } = await getCollections()
    const result = await userCollection.find().sort({ createdAt: -1 }).toArray()
    res.send(result)
}

export async function updateUserRole(req, res) {
    const { id } = req.params
    if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: 'Invalid user id' })
    }
    const { role } = req.body
    if (!['customer', 'seller', 'admin'].includes(role)) {
        return res.status(400).send({ message: 'Invalid role' })
    }
    const { userCollection } = await getCollections()
    const result = await userCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { role } }
    )
    res.send(result)
}
