import express from 'express'
import { exportToPDF, exportToDocx, exportToTxt } from '../controllers/exporter.js'

const router = express.Router()

// POST /api/export/pdf - Export content to PDF
router.post('/pdf', exportToPDF)

// POST /api/export/docx - Export content to DOCX
router.post('/docx', exportToDocx)

// POST /api/export/txt - Export content to TXT
router.post('/txt', exportToTxt)

export default router
