import { callOllama } from '../services/ollamaService.js'
import { analyzeText } from '../services/detectionService.js'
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

    console.log('Analyzing text for AI detection...')

    // Perform statistical analysis
    const metrics = await analyzeText(text)

    // Use LLM for contextual analysis
    const contextPrompt = `Analyze the following text for AI-generated characteristics. Consider factors like:
- Writing patterns and consistency
- Vocabulary usage and complexity
- Sentence structure variation
- Natural flow and coherence
- Human-like imperfections or quirks

Text to analyze:
"${text}"

Provide a brief analysis of whether this text appears to be AI-generated or human-written, focusing on linguistic patterns and naturalness. Be objective and specific.`

    const contextAnalysis = await callOllama(contextPrompt, 'llama3.1:latest')

    // Calculate AI probability based on metrics
    let aiProbability = 0
    
    // Perplexity scoring (lower = more AI-like)
    if (metrics.perplexity < 15) aiProbability += 25
    else if (metrics.perplexity < 25) aiProbability += 15
    else if (metrics.perplexity < 35) aiProbability += 5

    // Burstiness scoring (lower = more AI-like)
    if (metrics.burstiness < 0.3) aiProbability += 20
    else if (metrics.burstiness < 0.5) aiProbability += 10
    else if (metrics.burstiness < 0.7) aiProbability += 5

    // Context depth scoring (lower = more AI-like)
    if (metrics.contextDepth < 0.5) aiProbability += 15
    else if (metrics.contextDepth < 0.7) aiProbability += 8
    else if (metrics.contextDepth < 0.8) aiProbability += 3

    // Repetition scoring
    if (metrics.repetitionScore === 'High') aiProbability += 20
    else if (metrics.repetitionScore === 'Moderate') aiProbability += 10
    else if (metrics.repetitionScore === 'Low') aiProbability += 0

    // Vocabulary safety scoring
    if (metrics.vocabularySafety === 'High') aiProbability += 15
    else if (metrics.vocabularySafety === 'Moderate') aiProbability += 8
    else if (metrics.vocabularySafety === 'Low') aiProbability += 0

    // Ensure probability is within bounds
    aiProbability = Math.min(Math.max(aiProbability, 0), 100)

    // Determine confidence level
    let confidence
    if (aiProbability <= 40) confidence = 'Likely Human'
    else if (aiProbability <= 70) confidence = 'Mixed / Uncertain'
    else confidence = 'Likely AI-generated'

    const results = {
      ai_probability: Math.round(aiProbability),
      confidence,
      metrics: {
        perplexity: metrics.perplexity,
        burstiness: metrics.burstiness,
        context_depth: metrics.contextDepth,
        repetition: metrics.repetitionScore,
        vocabulary_safety: metrics.vocabularySafety
      },
      context_analysis: contextAnalysis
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
