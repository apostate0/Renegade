import { supabase } from './supabaseService.js'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Training data storage path
const trainingDataPath = path.join(__dirname, '../training-data')

// Ensure training data directory exists
const ensureTrainingDir = async () => {
  try {
    await fs.access(trainingDataPath)
  } catch {
    await fs.mkdir(trainingDataPath, { recursive: true })
  }
}

/**
 * Save user feedback for detection accuracy
 */
export const saveFeedback = async (feedbackData) => {
  try {
    const { 
      text, 
      predicted_score, 
      user_feedback, // 'correct', 'incorrect', 'partially_correct'
      actual_score, // User's assessment (0-100)
      feedback_type, // 'detection' or 'humanization'
      session_id 
    } = feedbackData

    // Save to Supabase
    const { data, error } = await supabase
      .from('training_feedback')
      .insert([{
        text,
        predicted_score,
        user_feedback,
        actual_score,
        feedback_type,
        session_id,
        created_at: new Date().toISOString()
      }])

    if (error) {
      console.error('Error saving feedback to Supabase:', error)
      // Fallback to local storage
      await saveLocalFeedback(feedbackData)
    }

    console.log('Feedback saved successfully')
    return { success: true, data }
  } catch (error) {
    console.error('Error saving feedback:', error)
    throw error
  }
}

/**
 * Save feedback locally as backup
 */
const saveLocalFeedback = async (feedbackData) => {
  try {
    await ensureTrainingDir()
    
    const filename = `feedback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.json`
    const filepath = path.join(trainingDataPath, filename)
    
    await fs.writeFile(filepath, JSON.stringify({
      ...feedbackData,
      timestamp: new Date().toISOString()
    }, null, 2))
    
    console.log('Feedback saved locally:', filename)
  } catch (error) {
    console.error('Error saving local feedback:', error)
  }
}

/**
 * Analyze feedback patterns to improve detection
 */
export const analyzeFeedbackPatterns = async () => {
  try {
    // Get recent feedback from Supabase
    const { data: feedback, error } = await supabase
      .from('training_feedback')
      .select('*')
      .eq('feedback_type', 'detection')
      .order('created_at', { ascending: false })
      .limit(1000)

    if (error) {
      console.error('Error fetching feedback:', error)
      return null
    }

    if (!feedback || feedback.length === 0) {
      console.log('No feedback data available for analysis')
      return null
    }

    // Analyze patterns
    const analysis = {
      total_feedback: feedback.length,
      accuracy_rate: 0,
      common_errors: [],
      score_adjustments: {},
      patterns: {}
    }

    // Calculate accuracy
    const correctPredictions = feedback.filter(f => f.user_feedback === 'correct').length
    analysis.accuracy_rate = (correctPredictions / feedback.length) * 100

    // Analyze score differences for adjustment recommendations
    const scoreAdjustments = {}
    feedback.forEach(f => {
      if (f.actual_score !== null && f.predicted_score !== null) {
        const difference = f.actual_score - f.predicted_score
        const textLength = f.text.length
        const lengthCategory = textLength < 200 ? 'short' : textLength < 500 ? 'medium' : 'long'
        
        if (!scoreAdjustments[lengthCategory]) {
          scoreAdjustments[lengthCategory] = []
        }
        scoreAdjustments[lengthCategory].push(difference)
      }
    })

    // Calculate average adjustments per category
    Object.keys(scoreAdjustments).forEach(category => {
      const adjustments = scoreAdjustments[category]
      const avgAdjustment = adjustments.reduce((sum, adj) => sum + adj, 0) / adjustments.length
      analysis.score_adjustments[category] = Math.round(avgAdjustment * 100) / 100
    })

    console.log('Feedback analysis completed:', analysis)
    return analysis
  } catch (error) {
    console.error('Error analyzing feedback:', error)
    return null
  }
}

/**
 * Get adaptive scoring adjustments based on training data
 */
export const getAdaptiveAdjustments = async (textLength, textComplexity) => {
  try {
    const analysis = await analyzeFeedbackPatterns()
    if (!analysis) return { adjustment: 0, confidence: 0.5 }

    const lengthCategory = textLength < 200 ? 'short' : textLength < 500 ? 'medium' : 'long'
    const adjustment = analysis.score_adjustments[lengthCategory] || 0
    const confidence = Math.min(analysis.accuracy_rate / 100, 1)

    return { adjustment, confidence }
  } catch (error) {
    console.error('Error getting adaptive adjustments:', error)
    return { adjustment: 0, confidence: 0.5 }
  }
}

/**
 * Train humanization effectiveness
 */
export const trackHumanizationEffectiveness = async (data) => {
  try {
    const {
      original_text,
      humanized_text,
      original_score,
      final_score,
      user_satisfaction, // 1-5 rating
      effectiveness_rating, // 1-5 rating
      session_id
    } = data

    const improvement = original_score - final_score
    const effectiveness = improvement > 0 ? 'effective' : 'ineffective'

    await saveFeedback({
      text: original_text,
      predicted_score: original_score,
      actual_score: final_score,
      user_feedback: effectiveness,
      feedback_type: 'humanization',
      session_id,
      additional_data: {
        humanized_text,
        improvement,
        user_satisfaction,
        effectiveness_rating
      }
    })

    return { success: true, improvement, effectiveness }
  } catch (error) {
    console.error('Error tracking humanization effectiveness:', error)
    throw error
  }
}

/**
 * Get training statistics
 */
export const getTrainingStats = async () => {
  try {
    const { data: detectionFeedback } = await supabase
      .from('training_feedback')
      .select('*')
      .eq('feedback_type', 'detection')

    const { data: humanizationFeedback } = await supabase
      .from('training_feedback')
      .select('*')
      .eq('feedback_type', 'humanization')

    const stats = {
      detection: {
        total_samples: detectionFeedback?.length || 0,
        accuracy_rate: 0,
        last_updated: null
      },
      humanization: {
        total_samples: humanizationFeedback?.length || 0,
        average_improvement: 0,
        success_rate: 0,
        last_updated: null
      }
    }

    if (detectionFeedback && detectionFeedback.length > 0) {
      const correct = detectionFeedback.filter(f => f.user_feedback === 'correct').length
      stats.detection.accuracy_rate = (correct / detectionFeedback.length) * 100
      stats.detection.last_updated = detectionFeedback[0].created_at
    }

    if (humanizationFeedback && humanizationFeedback.length > 0) {
      const improvements = humanizationFeedback
        .filter(f => f.additional_data?.improvement)
        .map(f => f.additional_data.improvement)
      
      if (improvements.length > 0) {
        stats.humanization.average_improvement = improvements.reduce((sum, imp) => sum + imp, 0) / improvements.length
        stats.humanization.success_rate = (improvements.filter(imp => imp > 0).length / improvements.length) * 100
      }
      stats.humanization.last_updated = humanizationFeedback[0].created_at
    }

    return stats
  } catch (error) {
    console.error('Error getting training stats:', error)
    return null
  }
}

/**
 * Initialize training tables in Supabase
 */
export const initializeTrainingTables = async () => {
  try {
    // This would typically be done via Supabase dashboard or migration
    // For now, we'll just ensure the service is ready
    console.log('Training service initialized')
    await ensureTrainingDir()
    return true
  } catch (error) {
    console.error('Error initializing training tables:', error)
    return false
  }
}
