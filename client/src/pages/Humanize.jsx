import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { Users, Copy, Download, FileText, Loader, TrendingUp, ArrowRight } from 'lucide-react'
import { humanizeContent, updateInputText, clearResults } from '../store/slices/humanizeSlice'
import FileUpload from '../components/FileUpload'

const Humanize = () => {
  const dispatch = useDispatch()
  const { inputText, humanizedText, metricImprovements, downloadUrls, loading, error } = useSelector(state => state.humanize)
  const [copied, setCopied] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!inputText.trim()) return
    
    dispatch(humanizeContent(inputText))
  }

  const handleInputChange = (value) => {
    dispatch(updateInputText(value))
  }

  const handleFileTextExtracted = (extractedText) => {
    if (extractedText) {
      dispatch(updateInputText(extractedText))
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(humanizedText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text:', err)
    }
  }

  const handleClear = () => {
    dispatch(clearResults())
    dispatch(updateInputText(''))
  }

  const MetricCard = ({ title, before, after, unit = '' }) => {
    const improvement = ((after - before) / before * 100).toFixed(1)
    const isImprovement = after > before
    
    return (
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-700 mb-3">{title}</h4>
        <div className="flex items-center justify-between">
          <div className="text-center">
            <div className="text-sm text-gray-500 mb-1">Before</div>
            <div className="text-lg font-semibold">{before}{unit}</div>
          </div>
          
          <ArrowRight className="text-gray-400" size={20} />
          
          <div className="text-center">
            <div className="text-sm text-gray-500 mb-1">After</div>
            <div className="text-lg font-semibold text-green-600">{after}{unit}</div>
          </div>
          
          <div className={`text-sm px-2 py-1 rounded ${isImprovement ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {isImprovement ? '+' : ''}{improvement}%
          </div>
        </div>
      </div>
    )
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
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
            <Users className="text-white" size={20} />
          </div>
          <h1 className="text-3xl font-bold">AI Content Humanizer</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Transform AI-generated content to sound more natural and human-like
        </p>
      </motion.div>

      <div className="space-y-8">
        {/* Input Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="card"
        >
          <h2 className="text-xl font-semibold mb-6">Content to Humanize</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                AI-Generated Text *
              </label>
              <textarea
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Paste your AI-generated content here to make it sound more human and natural..."
                className="textarea-field h-48"
                required
              />
              <div className="mt-2 text-sm text-gray-500">
                {inputText.length} characters
              </div>
              <div className="mt-3">
                <p className="text-sm text-gray-600 mb-2">Or upload a document:</p>
                <FileUpload 
                  onTextExtracted={handleFileTextExtracted}
                  placeholder="Drop PDF or DOCX files here to extract text for humanization"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading || !inputText.trim()}
                className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    <span>Humanizing...</span>
                  </>
                ) : (
                  <>
                    <Users size={20} />
                    <span>Humanize Content</span>
                  </>
                )}
              </motion.button>

              {(humanizedText || inputText) && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handleClear}
                  className="btn-secondary"
                >
                  Clear
                </motion.button>
              )}
            </div>
          </form>
        </motion.div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card"
          >
            <div className="flex items-center justify-center h-32">
              <div className="text-center">
                <Loader className="animate-spin mx-auto mb-4 text-primary-600" size={32} />
                <p className="text-gray-600">Humanizing your content...</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Results Section */}
        {humanizedText && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Humanized Content */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Humanized Content</h2>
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
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4 max-h-64 overflow-y-auto">
                <pre className="whitespace-pre-wrap text-sm text-gray-800 font-sans leading-relaxed">
                  {humanizedText}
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

            {/* Metric Improvements */}
            {metricImprovements && (
              <div className="card">
                <div className="flex items-center space-x-2 mb-6">
                  <TrendingUp size={20} />
                  <h2 className="text-xl font-semibold">Improvement Metrics</h2>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <MetricCard
                    title="Perplexity"
                    before={metricImprovements.perplexity.before}
                    after={metricImprovements.perplexity.after}
                  />
                  
                  <MetricCard
                    title="Burstiness"
                    before={metricImprovements.burstiness.before}
                    after={metricImprovements.burstiness.after}
                  />
                  
                  <MetricCard
                    title="Context Depth"
                    before={metricImprovements.context_depth.before}
                    after={metricImprovements.context_depth.after}
                  />
                </div>

                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-green-800 mb-2">Humanization Summary</h4>
                  <p className="text-green-700 text-sm">
                    Your content has been successfully humanized with improved perplexity, burstiness, and contextual depth. 
                    The rewritten version maintains the original meaning while sounding more natural and human-like.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Empty State */}
        {!humanizedText && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card"
          >
            <div className="flex items-center justify-center h-32 text-gray-500">
              <div className="text-center">
                <Users size={48} className="mx-auto mb-4 opacity-50" />
                <p>Your humanized content will appear here</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}

export default Humanize
