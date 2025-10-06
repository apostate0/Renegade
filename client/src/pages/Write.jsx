import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { PenTool, Download, Copy, FileText, Loader } from 'lucide-react'
import { generateContent, updateFormData, clearContent } from '../store/slices/writeSlice'
import FileUpload from '../components/FileUpload'

const Write = () => {
  const dispatch = useDispatch()
  const { formData, generatedContent, downloadUrls, loading, error } = useSelector(state => state.write)
  const [copied, setCopied] = useState(false)

  const handleInputChange = (field, value) => {
    dispatch(updateFormData({ [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.topic.trim()) return
    
    dispatch(generateContent(formData))
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text:', err)
    }
  }

  const handleClear = () => {
    dispatch(clearContent())
  }

  const handleFileTextExtracted = (extractedText) => {
    if (extractedText) {
      // If text is extracted from file, use it as the topic
      handleInputChange('topic', extractedText)
    }
  }

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
            <PenTool className="text-white" size={20} />
          </div>
          <h1 className="text-3xl font-bold">AI Writing Assistant</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Generate high-quality academic content with advanced AI assistance
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="card"
        >
          <h2 className="text-xl font-semibold mb-6">Content Settings</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Topic */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assignment Topic or Question *
              </label>
              <textarea
                value={formData.topic}
                onChange={(e) => handleInputChange('topic', e.target.value)}
                placeholder="Enter your assignment topic or research question..."
                className="textarea-field h-24"
                required
              />
              <div className="mt-3">
                <p className="text-sm text-gray-600 mb-2">Or upload a document:</p>
                <FileUpload 
                  onTextExtracted={handleFileTextExtracted}
                  placeholder="Drop PDF or DOCX files here to extract content as your topic"
                />
              </div>
            </div>

            {/* Academic Level & Assignment Type */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Academic Level
                </label>
                <select
                  value={formData.academic_level}
                  onChange={(e) => handleInputChange('academic_level', e.target.value)}
                  className="input-field"
                >
                  <option value="High School">High School</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Graduate">Graduate</option>
                  <option value="PhD">PhD</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assignment Type
                </label>
                <select
                  value={formData.assignment_type}
                  onChange={(e) => handleInputChange('assignment_type', e.target.value)}
                  className="input-field"
                >
                  <option value="Essay">Essay</option>
                  <option value="Research Paper">Research Paper</option>
                  <option value="Report">Report</option>
                  <option value="Analysis">Analysis</option>
                  <option value="Review">Review</option>
                </select>
              </div>
            </div>

            {/* Word Count & Style */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Word Count *
                </label>
                <input
                  type="number"
                  value={formData.word_count}
                  onChange={(e) => handleInputChange('word_count', parseInt(e.target.value) || 0)}
                  min="100"
                  max="10000"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Writing Style
                </label>
                <select
                  value={formData.style}
                  onChange={(e) => handleInputChange('style', e.target.value)}
                  className="input-field"
                >
                  <option value="Academic">Academic</option>
                  <option value="Analytical">Analytical</option>
                  <option value="Descriptive">Descriptive</option>
                  <option value="Argumentative">Argumentative</option>
                  <option value="Narrative">Narrative</option>
                </select>
              </div>
            </div>

            {/* Citation Style */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Citation Style
              </label>
              <select
                value={formData.citation_style}
                onChange={(e) => handleInputChange('citation_style', e.target.value)}
                className="input-field"
              >
                <option value="APA">APA</option>
                <option value="MLA">MLA</option>
                <option value="Chicago">Chicago</option>
                <option value="Harvard">Harvard</option>
                <option value="IEEE">IEEE</option>
              </select>
            </div>

            {/* Additional Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Any specific requirements, keywords, or guidelines..."
                className="textarea-field h-20"
              />
            </div>

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading || !formData.topic.trim()}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader className="animate-spin" size={20} />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <PenTool size={20} />
                  <span>Generate Content</span>
                </>
              )}
            </motion.button>
          </form>
        </motion.div>

        {/* Output */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Generated Content</h2>
            {generatedContent && (
              <div className="flex items-center space-x-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCopy}
                  className="btn-secondary flex items-center space-x-2"
                >
                  <Copy size={16} />
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleClear}
                  className="btn-secondary"
                >
                  Clear
                </motion.button>
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <Loader className="animate-spin mx-auto mb-4 text-primary-600" size={32} />
                <p className="text-gray-600">Generating your content...</p>
              </div>
            </div>
          ) : generatedContent ? (
            <div>
              <div className="bg-gray-50 rounded-lg p-4 mb-4 max-h-96 overflow-y-auto">
                <pre className="whitespace-pre-wrap text-sm text-gray-800 font-sans leading-relaxed">
                  {generatedContent}
                </pre>
              </div>

              {downloadUrls && (
                <div className="flex flex-wrap gap-2">
                  <a
                    href={downloadUrls.pdf}
                    download
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <Download size={16} />
                    <span>PDF</span>
                  </a>
                  <a
                    href={downloadUrls.docx}
                    download
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <FileText size={16} />
                    <span>DOCX</span>
                  </a>
                  <a
                    href={downloadUrls.txt}
                    download
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <FileText size={16} />
                    <span>TXT</span>
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <div className="text-center">
                <FileText size={48} className="mx-auto mb-4 opacity-50" />
                <p>Your generated content will appear here</p>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}

export default Write
