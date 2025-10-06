import express from 'express'
import { generateContent } from '../controllers/writer.js'

const router = express.Router()

// POST /api/write - Generate content
router.post('/', generateContent)

export default router
