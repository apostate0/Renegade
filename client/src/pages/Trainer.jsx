import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Upload, 
  Database, 
  Brain, 
  FileText, 
  BarChart3, 
  Trash2, 
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Plus,
  X
} from 'lucide-react'
import axios from 'axios'

const Trainer = () => {
  const [activeTab, setActiveTab] = useState('bulk-upload')
  const [trainingStats, setTrainingStats] = useState(null)
  const [bulkText, setBulkText] = useState('')
  const [bulkLabel, setBulkLabel] = useState('human') // 'human' or 'ai'
  const [bulkScore, setBulkScore] = useState('')
  const [manualEntries, setManualEntries] = useState([{ text: '', label: 'human', score: '' }])
  const [isTraining, setIsTraining] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [datasets, setDatasets] = useState([])
  const [selectedDataset, setSelectedDataset] = useState(null)
  const [editingDataset, setEditingDataset] = useState(null)
  const [newDatasetName, setNewDatasetName] = useState('')
  const [newDatasetDescription, setNewDatasetDescription] = useState('')
  const [processingJob, setProcessingJob] = useState(null)
  const [jobProgress, setJobProgress] = useState(0)
  const [pollInterval, setPollInterval] = useState(null)

  useEffect(() => {
    loadTrainingStats()
    loadDatasets()
    
    // Cleanup polling interval on unmount
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval)
      }
    }
  }, [])

  // Cleanup polling when job completes
  useEffect(() => {
    if (!processingJob && pollInterval) {
      clearInterval(pollInterval)
      setPollInterval(null)
    }
  }, [processingJob, pollInterval])

  const loadTrainingStats = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/training/statistics')
      setTrainingStats(response.data.statistics)
    } catch (error) {
      console.error('Error loading training stats:', error)
    }
  }

  const handleBulkUpload = async () => {
    if (!bulkText.trim()) return

    setUploadStatus('Processing...')
    
    try {
      // Split text into individual samples (by double newlines or other delimiter)
      const textSamples = bulkText.split(/\n\s*\n/).filter(text => text.trim().length > 50)
      
      // Format samples for bulk upload API
      const samples = textSamples.map(text => ({
        text: text.trim(),
        label: bulkLabel,
        score: bulkScore ? parseInt(bulkScore) : undefined
      }))

      const response = await axios.post('http://localhost:5000/api/training/bulk-upload', {
        samples
      })
      
      setUploadStatus(`Successfully uploaded ${response.data.results.successful}/${response.data.results.total_samples} samples`)
      setBulkText('')
      loadTrainingStats()
      
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus('Error uploading samples')
      console.error('Bulk upload error:', error)
    }
  }

  const handleManualSubmit = async () => {
    setUploadStatus('Processing manual entries...')
    
    try {
      let successCount = 0
      for (const entry of manualEntries) {
        if (entry.text.trim().length > 50) {
          try {
            await axios.post('http://localhost:5000/api/training/feedback/detection', {
              text: entry.text.trim(),
              predicted_score: entry.label === 'ai' ? 85 : 15,
              user_feedback: 'correct',
              actual_score: entry.score ? parseInt(entry.score) : (entry.label === 'ai' ? 90 : 10),
              session_id: `manual_entry_${Date.now()}`
            })
            successCount++
          } catch (error) {
            console.error('Error uploading entry:', error)
          }
        }
      }
      
      setUploadStatus(`Successfully uploaded ${successCount} manual entries`)
      setManualEntries([{ text: '', label: 'human', score: '' }])
      loadTrainingStats()
      
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus('Error uploading manual entries')
      console.error('Manual upload error:', error)
    }
  }

  const addManualEntry = () => {
    setManualEntries([...manualEntries, { text: '', label: 'human', score: '' }])
  }

  const removeManualEntry = (index) => {
    setManualEntries(manualEntries.filter((_, i) => i !== index))
  }

  const updateManualEntry = (index, field, value) => {
    const updated = [...manualEntries]
    updated[index][field] = value
    setManualEntries(updated)
  }

  const handleRetrain = async () => {
    setIsTraining(true)
    try {
      const response = await axios.post('http://localhost:5000/api/training/retrain')
      setUploadStatus('Model retrained successfully!')
      loadTrainingStats()
    } catch (error) {
      setUploadStatus('Error retraining model')
      console.error('Retrain error:', error)
    }
    setIsTraining(false)
    setTimeout(() => setUploadStatus(''), 3000)
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      setBulkText(e.target.result)
    }
    reader.readAsText(file)
  }

  const exportTrainingData = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/training/analyze')
      const dataStr = JSON.stringify(response.data, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `training_data_${new Date().toISOString().split('T')[0]}.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting data:', error)
    }
  }

  const loadDatasets = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/training/datasets')
      // Only store essential dataset info to reduce memory usage
      const lightDatasets = response.data.datasets.map(dataset => ({
        id: dataset.id,
        name: dataset.name,
        description: dataset.description,
        sampleCount: dataset.samples?.length || 0
      }))
      setDatasets(lightDatasets)
    } catch (error) {
      console.error('Error loading datasets:', error)
      // Initialize default datasets if none exist
      try {
        await axios.post('http://localhost:5000/api/training/datasets/initialize')
        const response = await axios.get('http://localhost:5000/api/training/datasets')
        const lightDatasets = response.data.datasets.map(dataset => ({
          id: dataset.id,
          name: dataset.name,
          description: dataset.description,
          sampleCount: dataset.samples?.length || 0
        }))
        setDatasets(lightDatasets)
      } catch (initError) {
        console.error('Error initializing datasets:', initError)
      }
    }
  }

  const loadPredefinedDataset = async (datasetId) => {
    setUploadStatus(`Loading dataset...`)
    
    try {
      const response = await axios.post(`http://localhost:5000/api/training/datasets/${datasetId}/load`)
      setUploadStatus(`Successfully loaded ${response.data.dataset_info.loaded_samples} samples from ${response.data.dataset_info.name}`)
      loadTrainingStats()
      
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus(`Error loading dataset`)
      console.error('Dataset load error:', error)
    }
  }

  const createNewDatasetHandler = async () => {
    if (!newDatasetName.trim()) return
    
    try {
      await axios.post('http://localhost:5000/api/training/datasets', {
        name: newDatasetName,
        description: newDatasetDescription,
        samples: []
      })
      
      setNewDatasetName('')
      setNewDatasetDescription('')
      setUploadStatus('Dataset created successfully!')
      loadDatasets()
      
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus('Error creating dataset')
      console.error('Error creating dataset:', error)
    }
  }

  const deleteDatasetHandler = async (datasetId) => {
    if (!confirm('Are you sure you want to delete this dataset?')) return
    
    try {
      await axios.delete(`http://localhost:5000/api/training/datasets/${datasetId}`)
      setUploadStatus('Dataset deleted successfully!')
      loadDatasets()
      
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus('Error deleting dataset')
      console.error('Error deleting dataset:', error)
    }
  }

  const editDataset = async (dataset) => {
    setEditingDataset(dataset)
    setSelectedDataset(dataset)
  }

  const saveDatasetChanges = async () => {
    if (!editingDataset) return
    
    try {
      await axios.put(`http://localhost:5000/api/training/datasets/${editingDataset.id}`, editingDataset)
      setUploadStatus('Dataset updated successfully!')
      setEditingDataset(null)
      setSelectedDataset(null)
      loadDatasets()
      
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus('Error updating dataset')
      console.error('Error updating dataset:', error)
    }
  }

  const handleFileUploadForDataset = async (files) => {
    if (!files || files.length === 0 || !editingDataset) return
    
    const totalSize = Array.from(files).reduce((sum, file) => sum + file.size, 0)
    const sizeMB = totalSize / (1024 * 1024)
    
    setUploadStatus(`Uploading ${files.length} files (${sizeMB.toFixed(2)}MB)...`)
    
    try {
      const formData = new FormData()
      Array.from(files).forEach(file => {
        formData.append('files', file)
      })
      
      const response = await axios.post('http://localhost:5000/api/training/process-files', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      
      if (response.data.success) {
        if (response.data.processing === 'background') {
          // Handle background processing
          setProcessingJob(response.data.jobId)
          setJobProgress(0)
          setUploadStatus(`Processing ${response.data.totalFiles} files in background (${response.data.totalSizeMB.toFixed(2)}MB)...`)
          
          // Start polling for progress
          startPolling(response.data.jobId)
          
        } else {
          // Handle immediate processing
          const newSamples = response.data.samples.map(sample => ({
            text: sample.text,
            label: 'human', // Default to human, user can change
            score: 20,
            source: sample.source
          }))
          
          if (newSamples.length > 0) {
            setEditingDataset({
              ...editingDataset,
              samples: [...(editingDataset.samples || []), ...newSamples]
            })
            setUploadStatus(`Added ${newSamples.length} samples from ${response.data.summary.successful_files} files`)
          } else {
            setUploadStatus('No valid text content found in uploaded files')
          }
          
          setTimeout(() => setUploadStatus(''), 5000)
        }
      } else {
        setUploadStatus('Error processing files')
        setTimeout(() => setUploadStatus(''), 5000)
      }
    } catch (error) {
      console.error('Error uploading files:', error)
      setUploadStatus('Error uploading files to server')
      setTimeout(() => setUploadStatus(''), 5000)
    }
  }

  const startPolling = (jobId) => {
    // Clear any existing interval
    if (pollInterval) {
      clearInterval(pollInterval)
    }
    
    const interval = setInterval(async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/training/jobs/${jobId}/status`)
        
        if (response.data.success) {
          const job = response.data.job
          setJobProgress(job.progress)
          
          if (job.status === 'completed') {
            // Job completed, get results
            clearInterval(interval)
            setPollInterval(null)
            
            const resultsResponse = await axios.get(`http://localhost:5000/api/training/jobs/${jobId}/results`)
            
            if (resultsResponse.data.success) {
              const newSamples = resultsResponse.data.samples.map(sample => ({
                text: sample.text,
                label: 'human',
                score: 20,
                source: sample.source
              }))
              
              setEditingDataset(prev => ({
                ...prev,
                samples: [...(prev.samples || []), ...newSamples]
              }))
              
              setUploadStatus(`✅ Processing complete! Added ${newSamples.length} samples from ${resultsResponse.data.summary.successful_files} files`)
              setProcessingJob(null)
              setJobProgress(0)
              
              setTimeout(() => setUploadStatus(''), 8000)
            }
            
          } else if (job.status === 'failed') {
            clearInterval(interval)
            setPollInterval(null)
            setUploadStatus(`❌ Processing failed: ${job.error}`)
            setProcessingJob(null)
            setJobProgress(0)
            setTimeout(() => setUploadStatus(''), 8000)
            
          } else if (job.status === 'processing') {
            setUploadStatus(`Processing... ${job.progress}% (${job.processedFiles}/${job.totalFiles} files, ${job.samplesExtracted} samples extracted)`)
          }
        }
      } catch (error) {
        console.error('Error polling job progress:', error)
        clearInterval(interval)
        setPollInterval(null)
        setUploadStatus('Error checking processing status')
        setProcessingJob(null)
        setJobProgress(0)
        setTimeout(() => setUploadStatus(''), 5000)
      }
    }, 3000) // Poll every 3 seconds instead of 2
    
    setPollInterval(interval)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center space-x-3 mb-4">
            <Brain className="text-purple-400" size={32} />
            <h1 className="text-3xl font-bold">AI Trainer Dashboard</h1>
            <div className="px-3 py-1 bg-red-600 text-xs rounded-full">ADMIN ONLY</div>
          </div>
          <p className="text-gray-300">
            Upload training datasets to improve AI detection and humanization capabilities
          </p>
        </motion.div>

        {/* Training Statistics */}
        {trainingStats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid md:grid-cols-3 gap-6 mb-8"
          >
            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-2">
                <BarChart3 className="text-blue-400" size={24} />
                <h3 className="text-lg font-semibold">Detection Training</h3>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-blue-400">{trainingStats.detection.total_samples}</p>
                <p className="text-sm text-gray-400">Training Samples</p>
                <p className="text-sm">
                  Accuracy: <span className="text-green-400">{trainingStats.detection.accuracy_rate.toFixed(1)}%</span>
                </p>
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-2">
                <FileText className="text-purple-400" size={24} />
                <h3 className="text-lg font-semibold">Humanization Training</h3>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-purple-400">{trainingStats.humanization.total_samples}</p>
                <p className="text-sm text-gray-400">Training Samples</p>
                <p className="text-sm">
                  Success Rate: <span className="text-green-400">{trainingStats.humanization.success_rate.toFixed(1)}%</span>
                </p>
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-2">
                <Database className="text-green-400" size={24} />
                <h3 className="text-lg font-semibold">Model Status</h3>
              </div>
              <div className="space-y-2">
                <button
                  onClick={handleRetrain}
                  disabled={isTraining}
                  className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg flex items-center justify-center space-x-2"
                >
                  {isTraining ? (
                    <RefreshCw className="animate-spin" size={16} />
                  ) : (
                    <Brain size={16} />
                  )}
                  <span>{isTraining ? 'Retraining...' : 'Retrain Model'}</span>
                </button>
                <button
                  onClick={exportTrainingData}
                  className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center justify-center space-x-2"
                >
                  <Download size={16} />
                  <span>Export Data</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Status Messages */}
        {uploadStatus && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`mb-6 p-4 rounded-lg ${
              uploadStatus.includes('Error') || uploadStatus.includes('❌')
                ? 'bg-red-900 border border-red-600' 
                : uploadStatus.includes('✅')
                ? 'bg-green-900 border border-green-600'
                : 'bg-blue-900 border border-blue-600'
            }`}
          >
            <div className="flex items-center space-x-2 mb-2">
              {uploadStatus.includes('Error') || uploadStatus.includes('❌') ? (
                <AlertTriangle className="text-red-400" size={20} />
              ) : uploadStatus.includes('✅') ? (
                <CheckCircle className="text-green-400" size={20} />
              ) : (
                <RefreshCw className="text-blue-400 animate-spin" size={20} />
              )}
              <span>{uploadStatus}</span>
            </div>
            
            {/* Progress Bar for Background Processing */}
            {processingJob && jobProgress > 0 && (
              <div className="mt-3">
                <div className="flex justify-between text-sm mb-1">
                  <span>Progress</span>
                  <span>{jobProgress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <motion.div
                    className="bg-blue-500 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${jobProgress}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Tabs */}
        <div className="mb-6">
          <div className="flex space-x-1 bg-gray-800 rounded-lg p-1">
            {[
              { id: 'bulk-upload', label: 'Bulk Upload', icon: Upload },
              { id: 'manual-entry', label: 'Manual Entry', icon: FileText },
              { id: 'datasets', label: 'Load Datasets', icon: Database },
              { id: 'editor', label: 'Dataset Editor', icon: FileText }
            ].map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                    activeTab === tab.id
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          {activeTab === 'bulk-upload' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Bulk Text Upload</h2>
                <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer flex items-center space-x-2">
                  <Upload size={16} />
                  <span>Upload File</span>
                  <input
                    type="file"
                    accept=".txt,.csv,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Content Type</label>
                  <select
                    value={bulkLabel}
                    onChange={(e) => setBulkLabel(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="human">Human Written</option>
                    <option value="ai">AI Generated</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">AI Probability Score (0-100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={bulkScore}
                    onChange={(e) => setBulkScore(e.target.value)}
                    placeholder="Auto-assign based on type"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Bulk Text Content (separate samples with double newlines)
                </label>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Paste multiple text samples here. Each sample should be separated by double newlines.

Sample 1 text here...

Sample 2 text here...

Sample 3 text here..."
                  className="w-full h-64 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 font-mono text-sm"
                />
                <p className="text-sm text-gray-400 mt-2">
                  {bulkText.split(/\n\s*\n/).filter(text => text.trim().length > 50).length} samples detected
                </p>
              </div>

              <button
                onClick={handleBulkUpload}
                disabled={!bulkText.trim()}
                className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 rounded-lg font-semibold flex items-center justify-center space-x-2"
              >
                <Upload size={20} />
                <span>Upload Training Data</span>
              </button>
            </div>
          )}

          {activeTab === 'manual-entry' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Manual Data Entry</h2>
                <button
                  onClick={addManualEntry}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg flex items-center space-x-2"
                >
                  <Plus size={16} />
                  <span>Add Entry</span>
                </button>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {manualEntries.map((entry, index) => (
                  <div key={index} className="bg-gray-700 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Entry {index + 1}</h4>
                      {manualEntries.length > 1 && (
                        <button
                          onClick={() => removeManualEntry(index)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">Type</label>
                        <select
                          value={entry.label}
                          onChange={(e) => updateManualEntry(index, 'label', e.target.value)}
                          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg"
                        >
                          <option value="human">Human Written</option>
                          <option value="ai">AI Generated</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium mb-1">AI Score (0-100)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={entry.score}
                          onChange={(e) => updateManualEntry(index, 'score', e.target.value)}
                          placeholder="Optional"
                          className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Text Content</label>
                      <textarea
                        value={entry.text}
                        onChange={(e) => updateManualEntry(index, 'text', e.target.value)}
                        placeholder="Enter the text sample here..."
                        className="w-full h-32 px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={handleManualSubmit}
                disabled={!manualEntries.some(entry => entry.text.trim().length > 50)}
                className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 rounded-lg font-semibold"
              >
                Submit Manual Entries
              </button>
            </div>
          )}

          {activeTab === 'datasets' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">Available Datasets</h2>
              <div className="grid md:grid-cols-2 gap-4">
                {datasets.map((dataset) => (
                  <div key={dataset.id} className="bg-gray-700 rounded-lg p-4">
                    <h3 className="font-semibold mb-2">{dataset.name}</h3>
                    <p className="text-sm text-gray-300 mb-3">
                      {dataset.description}
                    </p>
                    <p className="text-xs text-gray-400 mb-3">
                      {dataset.sampleCount || 0} samples
                    </p>
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => loadPredefinedDataset(dataset.id)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm"
                      >
                        Load Dataset
                      </button>
                      <button 
                        onClick={() => editDataset(dataset)}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'editor' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Dataset Editor</h2>
                <div className="flex space-x-3">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={newDatasetName}
                      onChange={(e) => setNewDatasetName(e.target.value)}
                      placeholder="Dataset name"
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newDatasetDescription}
                      onChange={(e) => setNewDatasetDescription(e.target.value)}
                      placeholder="Description"
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg"
                    />
                    <button
                      onClick={createNewDatasetHandler}
                      disabled={!newDatasetName.trim()}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg flex items-center space-x-2"
                    >
                      <Plus size={16} />
                      <span>Create</span>
                    </button>
                  </div>
                </div>
              </div>

              {editingDataset ? (
                <div className="bg-gray-700 rounded-lg p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Editing: {editingDataset.name}</h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={saveDatasetChanges}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={() => {setEditingDataset(null); setSelectedDataset(null)}}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Name</label>
                      <input
                        type="text"
                        value={editingDataset.name}
                        onChange={(e) => setEditingDataset({...editingDataset, name: e.target.value})}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Description</label>
                      <input
                        type="text"
                        value={editingDataset.description}
                        onChange={(e) => setEditingDataset({...editingDataset, description: e.target.value})}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Samples ({editingDataset.samples?.length || 0})</h4>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {editingDataset.samples?.map((sample, index) => (
                        <div key={index} className="bg-gray-600 rounded-lg p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex space-x-3">
                              <select
                                value={sample.label}
                                onChange={(e) => {
                                  const updated = [...editingDataset.samples]
                                  updated[index].label = e.target.value
                                  setEditingDataset({...editingDataset, samples: updated})
                                }}
                                className="px-2 py-1 bg-gray-700 border border-gray-500 rounded text-sm"
                              >
                                <option value="human">Human</option>
                                <option value="ai">AI</option>
                              </select>
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={sample.score || ''}
                                onChange={(e) => {
                                  const updated = [...editingDataset.samples]
                                  updated[index].score = parseInt(e.target.value) || 0
                                  setEditingDataset({...editingDataset, samples: updated})
                                }}
                                placeholder="Score"
                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-500 rounded text-sm"
                              />
                            </div>
                            <button
                              onClick={() => {
                                const updated = editingDataset.samples.filter((_, i) => i !== index)
                                setEditingDataset({...editingDataset, samples: updated})
                              }}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                          <textarea
                            value={sample.text}
                            onChange={(e) => {
                              const updated = [...editingDataset.samples]
                              updated[index].text = e.target.value
                              setEditingDataset({...editingDataset, samples: updated})
                            }}
                            className="w-full h-24 px-3 py-2 bg-gray-700 border border-gray-500 rounded-lg text-sm"
                          />
                        </div>
                      ))}
                      
                      <div className="space-y-3">
                        <button
                          onClick={() => {
                            const newSample = { text: '', label: 'human', score: 50 }
                            setEditingDataset({
                              ...editingDataset, 
                              samples: [...(editingDataset.samples || []), newSample]
                            })
                          }}
                          className="w-full px-4 py-3 border-2 border-dashed border-gray-600 rounded-lg hover:border-gray-500 flex items-center justify-center space-x-2"
                        >
                          <Plus size={20} />
                          <span>Add Sample Manually</span>
                        </button>
                        
                        <div className="flex items-center space-x-2">
                          <div className="flex-1 h-px bg-gray-600"></div>
                          <span className="text-gray-400 text-sm">or</span>
                          <div className="flex-1 h-px bg-gray-600"></div>
                        </div>
                        
                        <label className="w-full px-4 py-3 border-2 border-dashed border-blue-600 rounded-lg hover:border-blue-500 flex items-center justify-center space-x-2 cursor-pointer bg-blue-900/20 hover:bg-blue-900/30 transition-colors">
                          <Upload size={20} />
                          <span>Upload Files (PDF, DOCX, XLSX, TXT)</span>
                          <input
                            type="file"
                            multiple
                            accept=".pdf,.docx,.xlsx,.txt,.doc,.xls"
                            onChange={(e) => handleFileUploadForDataset(e.target.files)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Database size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="text-gray-400">Select a dataset to edit from the "Load Datasets" tab</p>
                </div>
              )}

              {datasets.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">Manage Datasets</h3>
                  <div className="grid gap-3">
                    {datasets.map((dataset) => (
                      <div key={dataset.id} className="flex items-center justify-between bg-gray-700 rounded-lg p-4">
                        <div>
                          <h4 className="font-medium">{dataset.name}</h4>
                          <p className="text-sm text-gray-400">{dataset.sampleCount || 0} samples</p>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => editDataset(dataset)}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteDatasetHandler(dataset.id)}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}

export default Trainer
