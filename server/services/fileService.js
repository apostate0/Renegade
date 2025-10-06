import PDFDocument from 'pdfkit'
import { Document, Packer, Paragraph, TextRun } from 'docx'
import fs from 'fs/promises'
import { createWriteStream } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const downloadsDir = path.join(__dirname, '../downloads')

// Ensure downloads directory exists
const ensureDownloadsDir = async () => {
  try {
    await fs.access(downloadsDir)
  } catch {
    await fs.mkdir(downloadsDir, { recursive: true })
  }
}

// Generate unique filename
const generateFilename = (baseName) => {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  return `${baseName}_${timestamp}_${random}`
}

// Generate PDF file
const generatePDF = async (content, filename) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 50,
        size: 'A4'
      })
      
      const filePath = path.join(downloadsDir, `${filename}.pdf`)
      const stream = createWriteStream(filePath)
      
      doc.pipe(stream)

      // Add title
      doc.fontSize(16)
        .font('Helvetica-Bold')
        .text('Generated Content', { align: 'center' })
        .moveDown()

      // Add content
      doc.fontSize(12)
        .font('Helvetica')
        .text(content, {
          width: 500,
          align: 'left',
          lineGap: 2
        })

      doc.end()

      stream.on('finish', () => {
        resolve(`/downloads/${filename}.pdf`)
      })

      stream.on('error', reject)

    } catch (error) {
      reject(error)
    }
  })
}

// Generate DOCX file
const generateDOCX = async (content, filename) => {
  try {
    const paragraphs = content.split('\n').map(paragraph => 
      new Paragraph({
        children: [new TextRun(paragraph || ' ')],
        spacing: {
          after: 200,
        },
      })
    )

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: 'Generated Content',
                bold: true,
                size: 28,
              }),
            ],
            spacing: {
              after: 400,
            },
          }),
          ...paragraphs
        ],
      }],
    })

    const buffer = await Packer.toBuffer(doc)
    const filePath = path.join(downloadsDir, `${filename}.docx`)
    await fs.writeFile(filePath, buffer)

    return `/downloads/${filename}.docx`
  } catch (error) {
    throw error
  }
}

// Generate TXT file
const generateTXT = async (content, filename) => {
  try {
    const filePath = path.join(downloadsDir, `${filename}.txt`)
    await fs.writeFile(filePath, content, 'utf8')
    return `/downloads/${filename}.txt`
  } catch (error) {
    throw error
  }
}

// Main function to generate all file formats
export const generateFiles = async (content, baseName = 'document') => {
  try {
    await ensureDownloadsDir()
    
    const filename = generateFilename(baseName)
    
    console.log('Generating downloadable files...')
    
    const [pdfUrl, docxUrl, txtUrl] = await Promise.all([
      generatePDF(content, filename),
      generateDOCX(content, filename),
      generateTXT(content, filename)
    ])

    return {
      pdf: pdfUrl,
      docx: docxUrl,
      txt: txtUrl
    }
  } catch (error) {
    console.error('Error generating files:', error)
    throw error
  }
}

// Clean up old files (optional utility)
export const cleanupOldFiles = async (maxAgeHours = 24) => {
  try {
    await ensureDownloadsDir()
    
    const files = await fs.readdir(downloadsDir)
    const now = Date.now()
    const maxAge = maxAgeHours * 60 * 60 * 1000

    for (const file of files) {
      const filePath = path.join(downloadsDir, file)
      const stats = await fs.stat(filePath)
      
      if (now - stats.mtime.getTime() > maxAge) {
        await fs.unlink(filePath)
        console.log(`Cleaned up old file: ${file}`)
      }
    }
  } catch (error) {
    console.error('Error cleaning up files:', error)
  }
}
