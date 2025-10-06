import { callOllama } from '../services/ollamaService.js'
import { analyzeText, getBinocularsAnalysis } from '../services/detectionService.js'
import { saveSession } from '../services/supabaseService.js'

export const detectAIContent = async (req, res) => {
  try {
    const { text } = req.body

    // Validate input
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Text is required for analysis' })
    }

    if (text.length < 50) {
      return res.status(400).json({ message: 'Text must be at least 50 characters long for accurate analysis' })
    }

    console.log('Analyzing text for AI detection with Binoculars...')

    let results

    try {
      // Use Binoculars detector directly
      const binocularsResult = await getBinocularsAnalysis(text)
      console.log('Binoculars analysis successful:', binocularsResult)
      
      results = {
        ai_probability: binocularsResult.ai_probability,
        confidence: binocularsResult.confidence,
        metrics: binocularsResult.metrics,
        context_analysis: `Binoculars Score: ${binocularsResult.binoculars_score} - ${binocularsResult.confidence}`
      }
      
    } catch (binocularsError) {
      console.error('Binoculars failed:', binocularsError.message)
      
      // Simple fallback - return high AI probability for formal text
      const sentences = text.split(/[.!?]+/).filter(s => s.trim())
      const avgLength = sentences.reduce((sum, s) => sum + s.split(' ').length, 0) / sentences.length
      const formalWords = (text.match(/\b(however|therefore|furthermore|moreover|additionally)\b/gi) || []).length
      
      let fallbackScore = 50 // Base score
      if (avgLength > 15) fallbackScore += 20
      if (formalWords > 0) fallbackScore += 15
      
      results = {
        ai_probability: Math.min(fallbackScore, 95),
        confidence: fallbackScore > 70 ? 'Likely AI-generated' : 'Mixed / Uncertain',
        metrics: {
          perplexity: 30,
          burstiness: 0.4,
          context_depth: 0.6,
          repetition: 'Moderate',
          vocabulary_safety: 'Moderate',
          ai_patterns: formalWords / sentences.length
        },
        context_analysis: 'Fallback analysis - Binoculars unavailable'
      }
    }

    // Save session data
    await saveSession({
      type: 'detect',
      input: { text },
      output: results,
      timestamp: new Date()
    })

    res.json(results)

  } catch (error) {
    console.error('Error detecting AI content:', error)
    res.status(500).json({ 
      message: 'Failed to analyze content',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}
