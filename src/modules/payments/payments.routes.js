import { Router } from 'express'
import {
    createCheckoutSession,
    getAllPayments,
    getPaymentsByBuyer,
    verifyPayment,
} from './payments.controller.js'

const router = Router()

router.get('/payments', getAllPayments)
router.get('/payments/:buyerEmail', getPaymentsByBuyer)
router.post('/create-checkout-session', createCheckoutSession)
router.post('/verify-payment', verifyPayment)

export default router
