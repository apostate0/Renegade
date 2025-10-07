import express from 'express'
import { 
  submitDetectionFeedback,
  submitHumanizationFeedback,
  getTrainingStatistics,
  analyzeFeedback,
  retrainModel,
  bulkUploadTrainingData,
  loadDataset,
  getDatasets,
  getDataset,
  createNewDataset,
  updateExistingDataset,
  deleteExistingDataset,
  initializeDatasets,
  processUploadedFiles,
  getJobStatus,
  getJobResults,
  getActiveJobs,
  addManualTrainingSamples
} from '../controllers/training.js'
import { upload } from '../services/fileProcessingService.js'

const router = express.Router()

// POST /api/training/feedback/detection - Submit detection feedback
router.post('/feedback/detection', submitDetectionFeedback)

// POST /api/training/feedback/humanization - Submit humanization feedback  
router.post('/feedback/humanization', submitHumanizationFeedback)

// GET /api/training/statistics - Get training statistics
router.get('/statistics', getTrainingStatistics)

// GET /api/training/analyze - Analyze feedback patterns
router.get('/analyze', analyzeFeedback)

// POST /api/training/retrain - Retrain model with latest data
router.post('/retrain', retrainModel)

// POST /api/training/bulk-upload - Bulk upload training data
router.post('/bulk-upload', bulkUploadTrainingData)

// Dataset management routes
router.get('/datasets', getDatasets)
router.get('/datasets/:dataset_id', getDataset)
router.post('/datasets', createNewDataset)
router.put('/datasets/:dataset_id', updateExistingDataset)
router.delete('/datasets/:dataset_id', deleteExistingDataset)
router.post('/datasets/:dataset_id/load', loadDataset)
router.post('/datasets/initialize', initializeDatasets)

// File processing route with error handling
router.post('/process-files', (req, res, next) => {
  upload.array('files', 10)(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err)
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ 
          message: 'File too large. Maximum file size is 10MB.',
          error: 'FILE_TOO_LARGE'
        })
      } else if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ 
          message: 'Too many files. Maximum 10 files allowed.',
          error: 'TOO_MANY_FILES'
        })
      } else if (err.message.includes('Invalid file type')) {
        return res.status(400).json({ 
          message: err.message,
          error: 'INVALID_FILE_TYPE'
        })
      } else {
        return res.status(500).json({ 
          message: 'File upload error',
          error: process.env.NODE_ENV === 'development' ? err.message : 'Upload failed'
        })
      }
    }
    next()
  })
}, processUploadedFiles)

// Background job management routes
router.get('/jobs/:jobId/status', getJobStatus)
router.get('/jobs/:jobId/results', getJobResults)
router.get('/jobs/active', getActiveJobs)

// Manual training data insertion
router.post('/manual-samples', addManualTrainingSamples)

export default router
