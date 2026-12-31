import 'dotenv/config'
import app from './src/app.js'
import { connectToMongoDB } from './src/config/db.js'

const port = process.env.PORT || 8000

await connectToMongoDB()

// Vercel invokes the exported app as a serverless function; only bind a
// port for local / traditional Node hosting.
export default app

if (process.env.VERCEL !== '1') {
    app.listen(port, () => {
        console.log(`BecheDaw server is running at: http://localhost:${port}`)
    })
}
