import express from 'express'
import { humanizeContent } from '../controllers/humanizer.js'

const router = express.Router()

// POST /api/humanize - Humanize AI content
router.post('/', humanizeContent)

export default router
