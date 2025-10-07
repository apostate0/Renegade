import EventEmitter from 'events'
import { extractTextFromFiles } from './fileProcessingService.js'

class BackgroundProcessor extends EventEmitter {
  constructor() {
    super()
    this.jobs = new Map()
    this.jobCounter = 0
  }

  /**
   * Start processing files in the background
   */
  async processFiles(files, userId = 'anonymous') {
    const jobId = `job_${++this.jobCounter}_${Date.now()}`
    
    const job = {
      id: jobId,
      userId,
      status: 'processing',
      progress: 0,
      totalFiles: files.length,
      processedFiles: 0,
      results: [],
      samples: [],
      startTime: Date.now(),
      error: null
    }

    this.jobs.set(jobId, job)
    
    // Start processing asynchronously
    this.processFilesAsync(jobId, files)
    
    return jobId
  }

  /**
   * Process files asynchronously with progress updates
   */
  async processFilesAsync(jobId, files) {
    const job = this.jobs.get(jobId)
    if (!job) return

    try {
      console.log(`Starting background processing for job ${jobId} with ${files.length} files`)
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        
        try {
          console.log(`Processing file ${i + 1}/${files.length}: ${file.originalname}`)
          
          // Process single file
          const result = await extractTextFromFiles([file])
          
          if (result && result.length > 0) {
            job.results.push(result[0])
            if (result[0].success) {
              job.samples.push(...result[0].samples)
            }
          }
          
          job.processedFiles++
          job.progress = Math.round((job.processedFiles / job.totalFiles) * 100)
          
          // Emit progress update
          this.emit('progress', {
            jobId,
            progress: job.progress,
            processedFiles: job.processedFiles,
            totalFiles: job.totalFiles,
            currentFile: file.originalname,
            samplesExtracted: job.samples.length
          })
          
          console.log(`Job ${jobId}: ${job.progress}% complete (${job.processedFiles}/${job.totalFiles})`)
          
        } catch (fileError) {
          console.error(`Error processing file ${file.originalname}:`, fileError)
          job.results.push({
            filename: file.originalname,
            success: false,
            error: fileError.message,
            samples: []
          })
          job.processedFiles++
          job.progress = Math.round((job.processedFiles / job.totalFiles) * 100)
        }
      }
      
      // Job completed successfully
      job.status = 'completed'
      job.endTime = Date.now()
      job.duration = job.endTime - job.startTime
      
      console.log(`Job ${jobId} completed in ${job.duration}ms. Extracted ${job.samples.length} samples.`)
      
      this.emit('completed', {
        jobId,
        results: job.results,
        samples: job.samples,
        summary: {
          total_files: job.totalFiles,
          successful_files: job.results.filter(r => r.success).length,
          failed_files: job.results.filter(r => !r.success).length,
          total_samples: job.samples.length,
          duration: job.duration
        }
      })
      
    } catch (error) {
      console.error(`Job ${jobId} failed:`, error)
      job.status = 'failed'
      job.error = error.message
      job.endTime = Date.now()
      job.duration = job.endTime - job.startTime
      
      this.emit('error', {
        jobId,
        error: error.message,
        duration: job.duration
      })
    }
  }

  /**
   * Get job status
   */
  getJobStatus(jobId) {
    const job = this.jobs.get(jobId)
    if (!job) {
      return null
    }

    return {
      id: job.id,
      status: job.status,
      progress: job.progress,
      processedFiles: job.processedFiles,
      totalFiles: job.totalFiles,
      samplesExtracted: job.samples.length,
      duration: job.endTime ? job.duration : Date.now() - job.startTime,
      error: job.error
    }
  }

  /**
   * Get job results (only if completed)
   */
  getJobResults(jobId) {
    const job = this.jobs.get(jobId)
    if (!job || job.status !== 'completed') {
      return null
    }

    return {
      results: job.results,
      samples: job.samples,
      summary: {
        total_files: job.totalFiles,
        successful_files: job.results.filter(r => r.success).length,
        failed_files: job.results.filter(r => !r.success).length,
        total_samples: job.samples.length,
        duration: job.duration
      }
    }
  }

  /**
   * Clean up old jobs (older than 1 hour)
   */
  cleanupOldJobs() {
    const oneHourAgo = Date.now() - (60 * 60 * 1000)
    
    for (const [jobId, job] of this.jobs.entries()) {
      if (job.startTime < oneHourAgo) {
        console.log(`Cleaning up old job: ${jobId}`)
        this.jobs.delete(jobId)
      }
    }
  }

  /**
   * Get all active jobs
   */
  getActiveJobs() {
    const activeJobs = []
    for (const [jobId, job] of this.jobs.entries()) {
      if (job.status === 'processing') {
        activeJobs.push({
          id: jobId,
          progress: job.progress,
          processedFiles: job.processedFiles,
          totalFiles: job.totalFiles,
          duration: Date.now() - job.startTime
        })
      }
    }
    return activeJobs
  }
}

// Create singleton instance
export const backgroundProcessor = new BackgroundProcessor()

// Clean up old jobs every 30 minutes
setInterval(() => {
  backgroundProcessor.cleanupOldJobs()
}, 30 * 60 * 1000)

export default backgroundProcessor
