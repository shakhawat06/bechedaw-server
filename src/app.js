import express from 'express'
import cors from 'cors'

import usersRouter from './modules/users/users.routes.js'
import productsRouter from './modules/products/products.routes.js'
import ordersRouter from './modules/orders/orders.routes.js'
import paymentsRouter from './modules/payments/payments.routes.js'

const app = express()

app.use(express.json())
app.use(cors())

app.get('/', (req, res) => {
    res.send('BecheDaw API is running')
})

app.use('/users', usersRouter)
app.use('/products', productsRouter)
app.use('/', ordersRouter)
app.use('/', paymentsRouter)

export default app
