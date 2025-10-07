import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

// Import routes
import writeRoutes from './routes/write.js'
import detectRoutes from './routes/detect.js'
import humanizeRoutes from './routes/humanize.js'
import exportRoutes from './routes/export.js'
import trainingRoutes from './routes/training.js'

// Import Supabase service
import { initializeDatabase } from './services/supabaseService.js'

// ES6 module compatibility
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Serve static files (for downloads)
app.use('/downloads', express.static(path.join(__dirname, 'downloads')))

// Initialize Supabase connection
const connectDB = async () => {
  try {
    const isInitialized = await initializeDatabase()
    if (isInitialized) {
      console.log('✅ Supabase Connected Successfully')
    } else {
      console.log('⚠️  Supabase connection established but tables may need to be created')
    }
  } catch (error) {
    console.error('Database connection error:', error)
    process.exit(1)
  }
}

// Routes
app.use('/api/write', writeRoutes)
app.use('/api/detect', detectRoutes)
app.use('/api/humanize', humanizeRoutes)
app.use('/api/export', exportRoutes)
app.use('/api/training', trainingRoutes)

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Renegade API is running',
    timestamp: new Date().toISOString()
  })
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  })
})

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' })
})

// Start server
const startServer = async () => {
  try {
    await connectDB()
    app.listen(PORT, () => {
      console.log(`🚀 Renegade server running on port ${PORT}`)
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()
