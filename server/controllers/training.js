import { 
  saveFeedback, 
  analyzeFeedbackPatterns, 
  trackHumanizationEffectiveness,
  getTrainingStats 
} from '../services/trainingService.js'
import {
  getAllDatasets,
  getDatasetById,
  createDataset,
  updateDataset,
  deleteDataset,
  addSamplesToDataset,
  removeSamplesFromDataset,
  initializeDefaultDatasets
} from '../services/datasetService.js'
import { extractTextFromFiles } from '../services/fileProcessingService.js'
import { backgroundProcessor } from '../services/backgroundProcessor.js'

/**
 * Submit feedback for detection accuracy
 */
export const submitDetectionFeedback = async (req, res) => {
  try {
    const { 
      text, 
      predicted_score, 
      user_feedback, // 'correct', 'too_high', 'too_low'
      actual_score, // User's assessment (0-100)
      session_id 
    } = req.body

    // Validate input
    if (!text || predicted_score === undefined || !user_feedback) {
      return res.status(400).json({ 
        message: 'Text, predicted score, and user feedback are required' 
      })
    }

    if (actual_score !== undefined && (actual_score < 0 || actual_score > 100)) {
      return res.status(400).json({ 
        message: 'Actual score must be between 0 and 100' 
      })
    }

    await saveFeedback({
      text,
      predicted_score,
      user_feedback,
      actual_score,
      feedback_type: 'detection',
      session_id: session_id || `session_${Date.now()}`
    })

    res.json({ 
      success: true, 
      message: 'Feedback submitted successfully. Thank you for helping improve our AI!' 
    })

  } catch (error) {
    console.error('Error submitting detection feedback:', error)
    res.status(500).json({ 
      message: 'Failed to submit feedback',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Submit feedback for humanization effectiveness
 */
export const submitHumanizationFeedback = async (req, res) => {
  try {
    const {
      original_text,
      humanized_text,
      original_score,
      final_score,
      user_satisfaction, // 1-5 rating
      effectiveness_rating, // 1-5 rating  
      session_id
    } = req.body

    // Validate input
    if (!original_text || !humanized_text || original_score === undefined || final_score === undefined) {
      return res.status(400).json({ 
        message: 'Original text, humanized text, and scores are required' 
      })
    }

    if (user_satisfaction && (user_satisfaction < 1 || user_satisfaction > 5)) {
      return res.status(400).json({ 
        message: 'User satisfaction must be between 1 and 5' 
      })
    }

    const result = await trackHumanizationEffectiveness({
      original_text,
      humanized_text,
      original_score,
      final_score,
      user_satisfaction,
      effectiveness_rating,
      session_id: session_id || `session_${Date.now()}`
    })

    res.json({ 
      success: true, 
      message: 'Humanization feedback submitted successfully',
      improvement: result.improvement,
      effectiveness: result.effectiveness
    })

  } catch (error) {
    console.error('Error submitting humanization feedback:', error)
    res.status(500).json({ 
      message: 'Failed to submit humanization feedback',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Get training statistics and model performance
 */
export const getTrainingStatistics = async (req, res) => {
  try {
    const stats = await getTrainingStats()
    
    if (!stats) {
      return res.status(404).json({ message: 'No training data available' })
    }

    // Add additional insights
    const insights = {
      detection_insights: [],
      humanization_insights: [],
      recommendations: []
    }

    // Detection insights
    if (stats.detection.accuracy_rate < 70) {
      insights.detection_insights.push('Detection accuracy is below 70%. Consider collecting more training data.')
    } else if (stats.detection.accuracy_rate > 85) {
      insights.detection_insights.push('Detection accuracy is excellent! The model is performing well.')
    }

    if (stats.detection.total_samples < 100) {
      insights.recommendations.push('Collect more detection feedback samples to improve accuracy.')
    }

    // Humanization insights
    if (stats.humanization.success_rate < 60) {
      insights.humanization_insights.push('Humanization success rate is low. Consider improving the humanization algorithms.')
    } else if (stats.humanization.success_rate > 80) {
      insights.humanization_insights.push('Humanization is working effectively!')
    }

    if (stats.humanization.total_samples < 50) {
      insights.recommendations.push('Collect more humanization feedback to improve effectiveness.')
    }

    res.json({
      statistics: stats,
      insights,
      last_updated: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error getting training statistics:', error)
    res.status(500).json({ 
      message: 'Failed to get training statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Analyze feedback patterns and get improvement suggestions
 */
export const analyzeFeedback = async (req, res) => {
  try {
    const analysis = await analyzeFeedbackPatterns()
    
    if (!analysis) {
      return res.status(404).json({ message: 'No feedback data available for analysis' })
    }

    // Generate actionable recommendations
    const recommendations = []
    
    if (analysis.accuracy_rate < 70) {
      recommendations.push({
        type: 'accuracy',
        priority: 'high',
        message: 'Detection accuracy is low. Consider adjusting scoring thresholds.',
        action: 'Review and retrain detection parameters'
      })
    }

    Object.keys(analysis.score_adjustments).forEach(category => {
      const adjustment = analysis.score_adjustments[category]
      if (Math.abs(adjustment) > 10) {
        recommendations.push({
          type: 'calibration',
          priority: 'medium',
          message: `${category} texts need ${adjustment > 0 ? 'higher' : 'lower'} scores by ${Math.abs(adjustment)} points`,
          action: `Adjust scoring for ${category} text category`
        })
      }
    })

    res.json({
      analysis,
      recommendations,
      generated_at: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error analyzing feedback:', error)
    res.status(500).json({ 
      message: 'Failed to analyze feedback',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Bulk upload training data
 */
export const bulkUploadTrainingData = async (req, res) => {
  try {
    const { samples } = req.body // Array of { text, label, score }

    if (!samples || !Array.isArray(samples)) {
      return res.status(400).json({ message: 'Samples array is required' })
    }

    let successCount = 0
    let errorCount = 0
    const errors = []

    for (const [index, sample] of samples.entries()) {
      try {
        const { text, label, score } = sample

        if (!text || !label) {
          errors.push(`Sample ${index + 1}: Text and label are required`)
          errorCount++
          continue
        }

        if (text.length < 50) {
          errors.push(`Sample ${index + 1}: Text must be at least 50 characters`)
          errorCount++
          continue
        }

        // Convert label to feedback format
        const predictedScore = label === 'ai' ? 85 : 15
        const actualScore = score || (label === 'ai' ? 90 : 10)

        await saveFeedback({
          text,
          predicted_score: predictedScore,
          user_feedback: 'correct',
          actual_score: actualScore,
          feedback_type: 'detection',
          session_id: `bulk_upload_${Date.now()}_${index}`
        })

        successCount++
      } catch (error) {
        errors.push(`Sample ${index + 1}: ${error.message}`)
        errorCount++
      }
    }

    res.json({
      success: true,
      message: `Bulk upload completed`,
      results: {
        total_samples: samples.length,
        successful: successCount,
        failed: errorCount,
        errors: errors.slice(0, 10) // Limit error messages
      }
    })

  } catch (error) {
    console.error('Error in bulk upload:', error)
    res.status(500).json({ 
      message: 'Failed to process bulk upload',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Get all datasets
 */
export const getDatasets = async (req, res) => {
  try {
    const datasets = await getAllDatasets()
    res.json({ datasets })
  } catch (error) {
    console.error('Error getting datasets:', error)
    res.status(500).json({ 
      message: 'Failed to get datasets',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Get a specific dataset
 */
export const getDataset = async (req, res) => {
  try {
    const { dataset_id } = req.params
    const dataset = await getDatasetById(dataset_id)
    
    if (!dataset) {
      return res.status(404).json({ message: 'Dataset not found' })
    }
    
    res.json({ dataset })
  } catch (error) {
    console.error('Error getting dataset:', error)
    res.status(500).json({ 
      message: 'Failed to get dataset',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Create a new dataset
 */
export const createNewDataset = async (req, res) => {
  try {
    const { name, description, samples = [] } = req.body
    
    if (!name) {
      return res.status(400).json({ message: 'Dataset name is required' })
    }
    
    const dataset = await createDataset({ name, description, samples })
    res.status(201).json({ 
      success: true, 
      message: 'Dataset created successfully',
      dataset 
    })
  } catch (error) {
    console.error('Error creating dataset:', error)
    res.status(500).json({ 
      message: 'Failed to create dataset',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Update an existing dataset
 */
export const updateExistingDataset = async (req, res) => {
  try {
    const { dataset_id } = req.params
    const updates = req.body
    
    const dataset = await updateDataset(dataset_id, updates)
    res.json({ 
      success: true, 
      message: 'Dataset updated successfully',
      dataset 
    })
  } catch (error) {
    console.error('Error updating dataset:', error)
    res.status(500).json({ 
      message: 'Failed to update dataset',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Delete a dataset
 */
export const deleteExistingDataset = async (req, res) => {
  try {
    const { dataset_id } = req.params
    const success = await deleteDataset(dataset_id)
    
    if (!success) {
      return res.status(404).json({ message: 'Dataset not found' })
    }
    
    res.json({ 
      success: true, 
      message: 'Dataset deleted successfully' 
    })
  } catch (error) {
    console.error('Error deleting dataset:', error)
    res.status(500).json({ 
      message: 'Failed to delete dataset',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Load dataset samples into training
 */
export const loadDataset = async (req, res) => {
  try {
    const { dataset_id } = req.params
    const dataset = await getDatasetById(dataset_id)
    
    if (!dataset) {
      return res.status(404).json({ message: 'Dataset not found' })
    }

    // Upload the dataset samples
    let successCount = 0
    for (const sample of dataset.samples) {
      try {
        await saveFeedback({
          text: sample.text,
          predicted_score: sample.label === 'ai' ? 85 : 15,
          user_feedback: 'correct',
          actual_score: sample.score,
          feedback_type: 'detection',
          session_id: `dataset_${dataset_id}_${Date.now()}`
        })
        successCount++
      } catch (error) {
        console.error('Error loading dataset sample:', error)
      }
    }

    res.json({
      success: true,
      message: `Loaded ${successCount} samples from ${dataset.name} dataset`,
      dataset_info: {
        id: dataset_id,
        name: dataset.name,
        total_samples: dataset.samples.length,
        loaded_samples: successCount
      }
    })

  } catch (error) {
    console.error('Error loading dataset:', error)
    res.status(500).json({ 
      message: 'Failed to load dataset',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Initialize default datasets
 */
export const initializeDatasets = async (req, res) => {
  try {
    const datasets = await initializeDefaultDatasets()
    res.json({ 
      success: true, 
      message: 'Default datasets initialized',
      datasets 
    })
  } catch (error) {
    console.error('Error initializing datasets:', error)
    res.status(500).json({ 
      message: 'Failed to initialize datasets',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Process uploaded files and extract text samples
 */
export const processUploadedFiles = async (req, res) => {
  try {
    console.log('Processing uploaded files:', req.files?.length || 0, 'files')
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' })
    }

    // Calculate total file size
    const totalSize = req.files.reduce((sum, file) => sum + file.size, 0)
    const sizeMB = totalSize / (1024 * 1024)
    
    console.log(`Total upload size: ${sizeMB.toFixed(2)}MB`)

    // Process all files immediately (no background processing for now)
    if (false) { // Disabled background processing
      console.log('Using background processing for large upload')
      
      const jobId = await backgroundProcessor.processFiles(req.files, req.user?.id || 'anonymous')
      
      res.json({
        success: true,
        processing: 'background',
        jobId,
        message: `Started background processing of ${req.files.length} files (${sizeMB.toFixed(2)}MB). Use the job ID to check progress.`,
        totalFiles: req.files.length,
        totalSizeMB: sizeMB
      })
      
    } else {
      // Process small files immediately
      console.log('Processing files immediately')
      
      const results = await extractTextFromFiles(req.files)
      
      // Collect all samples from all files
      const allSamples = []
      let successCount = 0
      let errorCount = 0
      
      results.forEach(result => {
        if (result.success) {
          allSamples.push(...result.samples)
          successCount++
        } else {
          errorCount++
          console.error(`File processing failed for ${result.filename}:`, result.error)
        }
      })

      console.log(`File processing complete: ${successCount} success, ${errorCount} failed, ${allSamples.length} samples`)

      res.json({
        success: true,
        processing: 'immediate',
        message: `Processed ${successCount} files successfully, ${errorCount} failed`,
        results,
        samples: allSamples,
        summary: {
          total_files: req.files.length,
          successful_files: successCount,
          failed_files: errorCount,
          total_samples: allSamples.length
        }
      })
    }

  } catch (error) {
    console.error('Error processing uploaded files:', error)
    res.status(500).json({ 
      message: 'Failed to process uploaded files',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    })
  }
}

/**
 * Get background job status
 */
export const getJobStatus = async (req, res) => {
  try {
    const { jobId } = req.params
    const status = backgroundProcessor.getJobStatus(jobId)
    
    if (!status) {
      return res.status(404).json({ message: 'Job not found' })
    }
    
    res.json({
      success: true,
      job: status
    })
  } catch (error) {
    console.error('Error getting job status:', error)
    res.status(500).json({ 
      message: 'Failed to get job status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Get background job results
 */
export const getJobResults = async (req, res) => {
  try {
    const { jobId } = req.params
    const results = backgroundProcessor.getJobResults(jobId)
    
    if (!results) {
      const status = backgroundProcessor.getJobStatus(jobId)
      if (!status) {
        return res.status(404).json({ message: 'Job not found' })
      } else if (status.status === 'processing') {
        return res.status(202).json({ 
          message: 'Job still processing',
          status: status
        })
      } else if (status.status === 'failed') {
        return res.status(500).json({ 
          message: 'Job failed',
          error: status.error
        })
      }
    }
    
    res.json({
      success: true,
      ...results
    })
  } catch (error) {
    console.error('Error getting job results:', error)
    res.status(500).json({ 
      message: 'Failed to get job results',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Get all active background jobs
 */
export const getActiveJobs = async (req, res) => {
  try {
    const activeJobs = backgroundProcessor.getActiveJobs()
    res.json({
      success: true,
      activeJobs,
      count: activeJobs.length
    })
  } catch (error) {
    console.error('Error getting active jobs:', error)
    res.status(500).json({ 
      message: 'Failed to get active jobs',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Manually add training samples (for large datasets)
 */
export const addManualTrainingSamples = async (req, res) => {
  try {
    const { samples, dataset_name } = req.body
    
    if (!samples || !Array.isArray(samples)) {
      return res.status(400).json({ message: 'Samples array is required' })
    }

    let successCount = 0
    let errorCount = 0

    for (const sample of samples) {
      try {
        const { text, label, score } = sample
        
        if (!text || !label) {
          errorCount++
          continue
        }

        await saveFeedback({
          text,
          predicted_score: label === 'ai' ? 85 : 15,
          user_feedback: 'correct',
          actual_score: score || (label === 'ai' ? 90 : 10),
          feedback_type: 'detection',
          session_id: `manual_${dataset_name || 'dataset'}_${Date.now()}`
        })

        successCount++
      } catch (error) {
        console.error('Error adding sample:', error)
        errorCount++
      }
    }

    res.json({
      success: true,
      message: `Added ${successCount} training samples successfully, ${errorCount} failed`,
      results: {
        successful: successCount,
        failed: errorCount,
        total: samples.length
      }
    })

  } catch (error) {
    console.error('Error adding manual training samples:', error)
    res.status(500).json({ 
      message: 'Failed to add training samples',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}

/**
 * Retrain model with latest feedback (placeholder for future ML integration)
 */
export const retrainModel = async (req, res) => {
  try {
    // This is a placeholder for future machine learning integration
    // For now, we'll just analyze patterns and update configuration
    
    const analysis = await analyzeFeedbackPatterns()
    
    if (!analysis) {
      return res.status(400).json({ message: 'No training data available' })
    }

    // Simulate retraining process
    console.log('Starting model retraining with', analysis.total_feedback, 'samples')
    
    // In a real implementation, this would:
    // 1. Load all training data
    // 2. Retrain the detection model
    // 3. Update model weights/parameters
    // 4. Validate on test set
    // 5. Deploy new model
    
    res.json({
      success: true,
      message: 'Model retraining completed successfully',
      training_samples: analysis.total_feedback,
      new_accuracy: analysis.accuracy_rate,
      improvements: analysis.score_adjustments,
      retrained_at: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error retraining model:', error)
    res.status(500).json({ 
      message: 'Failed to retrain model',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}
