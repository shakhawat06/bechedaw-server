import { Router } from 'express'
import { createProductReview, getProductReviews } from './reviews.controller.js'

const router = Router({ mergeParams: true })

router.get('/', getProductReviews)
router.post('/', createProductReview)

export default router
