import { MongoClient } from 'mongodb'

const client = (globalThis.__mongoClient ??= new MongoClient(
    process.env.MONGODB_CLIENT,
    { maxPoolSize: 5 }
))

let connected = false

export async function connectToMongoDB() {
    if (!connected) {
        await client.connect()
        connected = true
        console.log('You successfully connected to MongoDB!')
    }
    return client
}

export async function getDb() {
    const mongoClient = await connectToMongoDB()
    return mongoClient.db('bechedaw')
}

export async function getCollections() {
    const db = await getDb()
    return {
        userCollection: db.collection('user'),
        productCollection: db.collection('products'),
        orderCollection: db.collection('orders'),
        paymentCollection: db.collection('payments'),
        reviewCollection: db.collection('reviews'),
    }
}
