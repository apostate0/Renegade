import multer from 'multer'
import path from 'path'
import fs from 'fs/promises'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const pdfParse = require('pdf-parse')
import mammoth from 'mammoth'
import XLSX from 'xlsx'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/temp')
    try {
      await fs.mkdir(uploadDir, { recursive: true })
      cb(null, uploadDir)
    } catch (error) {
      cb(error)
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'text/plain',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/vnd.ms-word',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel'
  ]
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Invalid file type. Only TXT, PDF, DOCX, and XLSX files are allowed.'), false)
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit - back to stable
  }
})

/**
 * Extract text from uploaded files
 */
export const extractTextFromFiles = async (files) => {
  const results = []
  
  for (const file of files) {
    try {
      let text = ''
      const filePath = file.path
      
      if (file.mimetype === 'text/plain') {
        // Handle TXT files
        text = await fs.readFile(filePath, 'utf8')
      } else if (file.mimetype === 'application/pdf') {
        // Handle PDF files using pdf-parse
        try {
          const buffer = await fs.readFile(filePath)
          const pdfData = await pdfParse(buffer)
          text = pdfData.text
          
          if (!text || text.trim().length < 10) {
            text = `[PDF file: ${file.originalname}] - No readable text found in PDF. The file might be image-based or corrupted.`
          }
        } catch (error) {
          console.error(`Error parsing PDF ${file.originalname}:`, error)
          text = `[PDF file: ${file.originalname}] - Error extracting text from PDF: ${error.message}`
        }
      } else if (file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        // Handle DOCX files using mammoth
        try {
          const result = await mammoth.extractRawText({ path: filePath })
          text = result.value
          
          if (!text || text.trim().length < 10) {
            text = `[DOCX file: ${file.originalname}] - No readable text found in DOCX file.`
          }
          
          // Log any warnings from mammoth
          if (result.messages && result.messages.length > 0) {
            console.log(`Mammoth warnings for ${file.originalname}:`, result.messages)
          }
        } catch (error) {
          console.error(`Error parsing DOCX ${file.originalname}:`, error)
          text = `[DOCX file: ${file.originalname}] - Error extracting text from DOCX: ${error.message}`
        }
      } else if (file.mimetype === 'application/msword') {
        // Handle older DOC files - mammoth doesn't support these well
        text = `[DOC file: ${file.originalname}] - Legacy DOC format not supported. Please convert to DOCX or TXT format.`
      } else if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                 file.mimetype === 'application/vnd.ms-excel') {
        // Handle XLSX/XLS files using xlsx
        try {
          console.log(`Processing XLSX file: ${file.originalname}`)
          const workbook = XLSX.readFile(filePath)
          const allText = []
          
          // Process all sheets
          workbook.SheetNames.forEach(sheetName => {
            console.log(`Processing sheet: ${sheetName}`)
            const sheet = workbook.Sheets[sheetName]
            
            try {
              const sheetData = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
              
              // Convert sheet data to text
              sheetData.forEach((row, rowIndex) => {
                try {
                  const rowText = row.filter(cell => cell && cell.toString().trim()).join(' ')
                  if (rowText.trim().length > 0) {
                    allText.push(rowText.trim())
                  }
                } catch (rowError) {
                  console.error(`Error processing row ${rowIndex} in sheet ${sheetName}:`, rowError)
                }
              })
            } catch (sheetError) {
              console.error(`Error processing sheet ${sheetName}:`, sheetError)
              allText.push(`[Sheet: ${sheetName}] - Error processing sheet: ${sheetError.message}`)
            }
          })
          
          text = allText.join('\n')
          
          if (!text || text.trim().length < 10) {
            text = `[XLSX file: ${file.originalname}] - No readable text content found in spreadsheet.`
          }
          
          console.log(`XLSX processing complete for ${file.originalname}: ${text.length} characters extracted`)
        } catch (error) {
          console.error(`Error parsing XLSX ${file.originalname}:`, error)
          text = `[XLSX file: ${file.originalname}] - Error extracting text from spreadsheet: ${error.message}`
        }
      }
      
      // Clean up the uploaded file
      try {
        await fs.unlink(filePath)
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError)
      }
      
      // Split text into samples if it's long
      const samples = []
      if (text.trim().length > 50) {
        const chunks = text.split(/\n\s*\n/).filter(chunk => chunk.trim().length > 50)
        
        if (chunks.length > 1) {
          chunks.forEach((chunk, index) => {
            samples.push({
              text: chunk.trim(),
              source: `${file.originalname} (part ${index + 1})`,
              filename: file.originalname
            })
          })
        } else {
          samples.push({
            text: text.trim(),
            source: file.originalname,
            filename: file.originalname
          })
        }
      }
      
      results.push({
        filename: file.originalname,
        mimetype: file.mimetype,
        samples,
        success: true
      })
      
    } catch (error) {
      console.error(`Error processing file ${file.originalname}:`, error)
      
      // Clean up the uploaded file even on error
      try {
        await fs.unlink(file.path)
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError)
      }
      
      results.push({
        filename: file.originalname,
        mimetype: file.mimetype,
        samples: [],
        success: false,
        error: error.message
      })
    }
  }
  
  return results
}

/**
 * Clean up old temporary files
 */
export const cleanupTempFiles = async () => {
  try {
    const tempDir = path.join(__dirname, '../uploads/temp')
    const files = await fs.readdir(tempDir)
    const now = Date.now()
    const maxAge = 60 * 60 * 1000 // 1 hour
    
    for (const file of files) {
      const filePath = path.join(tempDir, file)
      const stats = await fs.stat(filePath)
      
      if (now - stats.mtime.getTime() > maxAge) {
        await fs.unlink(filePath)
        console.log(`Cleaned up old temp file: ${file}`)
      }
    }
  } catch (error) {
    console.error('Error cleaning up temp files:', error)
  }
}

// Run cleanup every hour
setInterval(cleanupTempFiles, 60 * 60 * 1000)
