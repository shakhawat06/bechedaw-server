import { Router } from 'express'
import {
    createOrder,
    deleteOrder,
    getAllOrders,
    getOrderById,
    getOrdersByBuyer,
    getOrdersBySeller,
    updateOrderStatus,
} from './orders.controller.js'

const router = Router()

router.post('/orders', createOrder)
router.get('/orders', getAllOrders)
router.get('/orders/:id', getOrderById)
router.patch('/orders/:id', updateOrderStatus)
router.delete('/orders/:id', deleteOrder)

router.get('/my-orders/:buyerEmail', getOrdersByBuyer)
router.get('/seller-orders/:sellerEmail', getOrdersBySeller)

export default router
