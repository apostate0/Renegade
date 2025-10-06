import express from 'express'
import { detectAIContent } from '../controllers/detector.js'

const router = express.Router()

// POST /api/detect - Detect AI content
router.post('/', detectAIContent)

export default router
