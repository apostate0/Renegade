import mongoose from 'mongoose'

// Session schema for storing user interactions
const sessionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['write', 'detect', 'humanize'],
    required: true
  },
  input: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  output: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  ipAddress: String,
  userAgent: String,
  processingTime: Number, // in milliseconds
  success: {
    type: Boolean,
    default: true
  },
  error: String
}, {
  timestamps: true
})

// Create indexes for better query performance
sessionSchema.index({ type: 1, timestamp: -1 })
sessionSchema.index({ timestamp: -1 })

const Session = mongoose.model('Session', sessionSchema)

// Save session data
export const saveSession = async (sessionData) => {
  try {
    const session = new Session(sessionData)
    await session.save()
    console.log(`Session saved: ${sessionData.type}`)
    return session
  } catch (error) {
    console.error('Error saving session:', error)
    // Don't throw error to avoid breaking the main functionality
    return null
  }
}

// Get session statistics
export const getSessionStats = async (timeframe = '24h') => {
  try {
    let startDate
    const now = new Date()

    switch (timeframe) {
      case '1h':
        startDate = new Date(now.getTime() - 60 * 60 * 1000)
        break
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        break
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        break
      default:
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    }

    const stats = await Session.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate },
          success: true
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          avgProcessingTime: { $avg: '$processingTime' }
        }
      }
    ])

    const totalSessions = await Session.countDocuments({
      timestamp: { $gte: startDate },
      success: true
    })

    const errorCount = await Session.countDocuments({
      timestamp: { $gte: startDate },
      success: false
    })

    return {
      timeframe,
      totalSessions,
      errorCount,
      successRate: totalSessions / (totalSessions + errorCount) * 100,
      breakdown: stats.reduce((acc, stat) => {
        acc[stat._id] = {
          count: stat.count,
          avgProcessingTime: Math.round(stat.avgProcessingTime || 0)
        }
        return acc
      }, {})
    }
  } catch (error) {
    console.error('Error getting session stats:', error)
    return null
  }
}

// Get recent sessions
export const getRecentSessions = async (limit = 10, type = null) => {
  try {
    const query = type ? { type } : {}
    
    const sessions = await Session.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .select('type timestamp success processingTime')
      .lean()

    return sessions
  } catch (error) {
    console.error('Error getting recent sessions:', error)
    return []
  }
}

// Clean up old sessions
export const cleanupOldSessions = async (maxAgeDays = 30) => {
  try {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - maxAgeDays)

    const result = await Session.deleteMany({
      timestamp: { $lt: cutoffDate }
    })

    console.log(`Cleaned up ${result.deletedCount} old sessions`)
    return result.deletedCount
  } catch (error) {
    console.error('Error cleaning up old sessions:', error)
    return 0
  }
}
