import { Router } from 'express'
import {
    createProduct,
    deleteProduct,
    getProductById,
    getProducts,
    updateProduct,
} from './products.controller.js'
import reviewsRouter from '../reviews/reviews.routes.js'

const router = Router()

router.post('/', createProduct)
router.get('/', getProducts)
router.get('/:id', getProductById)
router.patch('/:id', updateProduct)
router.delete('/:id', deleteProduct)

router.use('/:id/reviews', reviewsRouter)

export default router
