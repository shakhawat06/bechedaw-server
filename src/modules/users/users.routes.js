import { Router } from 'express'
import { getAllUsers, updateUserRole } from './users.controller.js'

const router = Router()

router.get('/', getAllUsers)
router.patch('/:id', updateUserRole)

export default router
