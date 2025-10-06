import PDFDocument from 'pdfkit'
import { Document, Packer, Paragraph, TextRun } from 'docx'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Ensure downloads directory exists
const downloadsDir = path.join(__dirname, '../downloads')

const ensureDownloadsDir = async () => {
  try {
    await fs.access(downloadsDir)
  } catch {
    await fs.mkdir(downloadsDir, { recursive: true })
  }
}

export const exportToPDF = async (req, res) => {
  try {
    const { content, filename = 'document' } = req.body

    if (!content) {
      return res.status(400).json({ message: 'Content is required' })
    }

    await ensureDownloadsDir()

    const doc = new PDFDocument()
    const filePath = path.join(downloadsDir, `${filename}.pdf`)
    
    // Create write stream
    const stream = fs.createWriteStream(filePath)
    doc.pipe(stream)

    // Add content to PDF
    doc.fontSize(12)
    doc.text(content, {
      width: 410,
      align: 'left'
    })

    doc.end()

    // Wait for file to be written
    await new Promise((resolve, reject) => {
      stream.on('finish', resolve)
      stream.on('error', reject)
    })

    res.json({
      success: true,
      download_url: `/downloads/${filename}.pdf`,
      filename: `${filename}.pdf`
    })

  } catch (error) {
    console.error('Error exporting to PDF:', error)
    res.status(500).json({ message: 'Failed to export to PDF' })
  }
}

export const exportToDocx = async (req, res) => {
  try {
    const { content, filename = 'document' } = req.body

    if (!content) {
      return res.status(400).json({ message: 'Content is required' })
    }

    await ensureDownloadsDir()

    // Create DOCX document
    const doc = new Document({
      sections: [{
        properties: {},
        children: content.split('\n').map(paragraph => 
          new Paragraph({
            children: [new TextRun(paragraph || ' ')],
          })
        ),
      }],
    })

    // Generate buffer
    const buffer = await Packer.toBuffer(doc)
    
    // Write to file
    const filePath = path.join(downloadsDir, `${filename}.docx`)
    await fs.writeFile(filePath, buffer)

    res.json({
      success: true,
      download_url: `/downloads/${filename}.docx`,
      filename: `${filename}.docx`
    })

  } catch (error) {
    console.error('Error exporting to DOCX:', error)
    res.status(500).json({ message: 'Failed to export to DOCX' })
  }
}

export const exportToTxt = async (req, res) => {
  try {
    const { content, filename = 'document' } = req.body

    if (!content) {
      return res.status(400).json({ message: 'Content is required' })
    }

    await ensureDownloadsDir()

    const filePath = path.join(downloadsDir, `${filename}.txt`)
    await fs.writeFile(filePath, content, 'utf8')

    res.json({
      success: true,
      download_url: `/downloads/${filename}.txt`,
      filename: `${filename}.txt`
    })

  } catch (error) {
    console.error('Error exporting to TXT:', error)
    res.status(500).json({ message: 'Failed to export to TXT' })
  }
}
