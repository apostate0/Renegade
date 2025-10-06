import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, X, AlertCircle } from 'lucide-react'
import { motion } from 'framer-motion'
import * as pdfjsLib from 'pdfjs-dist'
import mammoth from 'mammoth'

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

const FileUpload = ({ onTextExtracted, placeholder = "Drop PDF or DOCX files here, or click to browse" }) => {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState(null)
  const [uploadedFile, setUploadedFile] = useState(null)

  const extractTextFromPDF = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
      let fullText = ''

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const textContent = await page.getTextContent()
        const pageText = textContent.items.map(item => item.str).join(' ')
        fullText += pageText + '\n'
      }

      return fullText.trim()
    } catch (error) {
      throw new Error('Failed to extract text from PDF: ' + error.message)
    }
  }

  const extractTextFromDocx = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const result = await mammoth.extractRawText({ arrayBuffer })
      return result.value.trim()
    } catch (error) {
      throw new Error('Failed to extract text from DOCX: ' + error.message)
    }
  }

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0]
    if (!file) return

    setIsProcessing(true)
    setError(null)
    setUploadedFile(file)

    try {
      let extractedText = ''

      if (file.type === 'application/pdf') {
        extractedText = await extractTextFromPDF(file)
      } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        extractedText = await extractTextFromDocx(file)
      } else {
        throw new Error('Unsupported file type. Please upload PDF or DOCX files only.')
      }

      if (!extractedText || extractedText.length < 10) {
        throw new Error('No text could be extracted from the file or the text is too short.')
      }

      onTextExtracted(extractedText)
    } catch (err) {
      setError(err.message)
      setUploadedFile(null)
    } finally {
      setIsProcessing(false)
    }
  }, [onTextExtracted])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxFiles: 1,
    disabled: isProcessing
  })

  const removeFile = () => {
    setUploadedFile(null)
    setError(null)
    onTextExtracted('')
  }

  return (
    <div className="space-y-4">
      <motion.div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200
          ${isDragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-300 hover:border-gray-400'}
          ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
          ${error ? 'border-red-300 bg-red-50' : ''}
        `}
        whileHover={!isProcessing ? { scale: 1.02 } : {}}
        whileTap={!isProcessing ? { scale: 0.98 } : {}}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center space-y-3">
          {isProcessing ? (
            <>
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <p className="text-sm text-gray-600">Processing file...</p>
            </>
          ) : (
            <>
              <Upload className={`h-8 w-8 ${error ? 'text-red-500' : 'text-gray-400'}`} />
              <div>
                <p className={`text-sm ${error ? 'text-red-600' : 'text-gray-600'}`}>
                  {placeholder}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Supports PDF and DOCX files (max 10MB)
                </p>
              </div>
            </>
          )}
        </div>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg"
        >
          <AlertCircle size={16} />
          <span className="text-sm">{error}</span>
        </motion.div>
      )}

      {uploadedFile && !error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between bg-green-50 border border-green-200 p-3 rounded-lg"
        >
          <div className="flex items-center space-x-2">
            <File className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-800 font-medium">{uploadedFile.name}</span>
            <span className="text-xs text-green-600">
              ({(uploadedFile.size / 1024 / 1024).toFixed(1)} MB)
            </span>
          </div>
          <button
            onClick={removeFile}
            className="text-green-600 hover:text-green-800 transition-colors"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </div>
  )
}

export default FileUpload
