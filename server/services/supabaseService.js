import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file')
  console.error('Current SUPABASE_URL:', supabaseUrl)
  console.error('Current SUPABASE_ANON_KEY:', supabaseKey ? 'Set' : 'Not set')
  process.exit(1)
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Save session data
export const saveSession = async (sessionData) => {
  try {
    const { data, error } = await supabase
      .from('sessions')
      .insert([{
        type: sessionData.type,
        input: sessionData.input,
        output: sessionData.output,
        timestamp: sessionData.timestamp || new Date().toISOString(),
        success: sessionData.success !== false,
        error: sessionData.error || null,
        processing_time: sessionData.processingTime || null,
        ip_address: sessionData.ipAddress || null,
        user_agent: sessionData.userAgent || null
      }])
      .select()

    if (error) {
      console.error('Error saving session to Supabase:', error)
      return null
    }

    console.log(`Session saved: ${sessionData.type}`)
    return data[0]
  } catch (error) {
    console.error('Error saving session:', error)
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

    const { data, error } = await supabase
      .from('sessions')
      .select('type, success, processing_time')
      .gte('timestamp', startDate.toISOString())

    if (error) {
      console.error('Error getting session stats:', error)
      return null
    }

    const totalSessions = data.filter(s => s.success).length
    const errorCount = data.filter(s => !s.success).length
    
    const breakdown = data.reduce((acc, session) => {
      if (session.success) {
        if (!acc[session.type]) {
          acc[session.type] = { count: 0, avgProcessingTime: 0, totalTime: 0 }
        }
        acc[session.type].count++
        if (session.processing_time) {
          acc[session.type].totalTime += session.processing_time
          acc[session.type].avgProcessingTime = Math.round(acc[session.type].totalTime / acc[session.type].count)
        }
      }
      return acc
    }, {})

    return {
      timeframe,
      totalSessions,
      errorCount,
      successRate: totalSessions / (totalSessions + errorCount) * 100,
      breakdown
    }
  } catch (error) {
    console.error('Error getting session stats:', error)
    return null
  }
}

// Get recent sessions
export const getRecentSessions = async (limit = 10, type = null) => {
  try {
    let query = supabase
      .from('sessions')
      .select('type, timestamp, success, processing_time')
      .order('timestamp', { ascending: false })
      .limit(limit)

    if (type) {
      query = query.eq('type', type)
    }

    const { data, error } = query

    if (error) {
      console.error('Error getting recent sessions:', error)
      return []
    }

    return data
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

    const { error } = await supabase
      .from('sessions')
      .delete()
      .lt('timestamp', cutoffDate.toISOString())

    if (error) {
      console.error('Error cleaning up old sessions:', error)
      return 0
    }

    console.log('Cleaned up old sessions')
    return 1 // Supabase doesn't return count, so we return 1 for success
  } catch (error) {
    console.error('Error cleaning up old sessions:', error)
    return 0
  }
}

// Initialize database tables
export const initializeDatabase = async () => {
  try {
    // Check if sessions table exists by trying to select from it
    const { data, error } = await supabase
      .from('sessions')
      .select('id')
      .limit(1)

    if (error && error.code === 'PGRST116') {
      console.log('Sessions table does not exist. Please create it in your Supabase dashboard.')
      console.log('SQL to create the table:')
      console.log(`
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  input JSONB NOT NULL,
  output JSONB NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  success BOOLEAN DEFAULT TRUE,
  error TEXT,
  processing_time INTEGER,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_type_timestamp ON sessions(type, timestamp);
CREATE INDEX idx_sessions_timestamp ON sessions(timestamp);
      `)
      return false
    }

    console.log('Supabase connection successful')
    return true
  } catch (error) {
    console.error('Error initializing database:', error)
    return false
  }
}
