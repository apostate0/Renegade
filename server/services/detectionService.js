import natural from 'natural'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import { getAdaptiveAdjustments } from './trainingService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const serverDir = path.dirname(__dirname) // Go up one level to server directory

// Call Binoculars Python detector
const callBinocularsDetector = async (text) => {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(serverDir, 'python-services', 'lightweight_detector.py')
    console.log('Attempting to call Python script at:', pythonScript)
    console.log('Python script exists:', fs.existsSync(pythonScript))
    const pythonProcess = spawn('python', [pythonScript, text])
    
    let output = ''
    let errorOutput = ''
    
    pythonProcess.stdout.on('data', (data) => {
      output += data.toString()
    })
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString()
    })
    
    pythonProcess.on('close', (code) => {
      console.log(`Python process exited with code: ${code}`)
      console.log('Python stdout:', output)
      console.log('Python stderr:', errorOutput)
      
      if (code === 0) {
        try {
          const result = JSON.parse(output.trim())
          console.log('Successfully parsed Python result:', result)
          resolve(result)
        } catch (parseError) {
          console.error('Failed to parse Python output:', parseError.message)
          reject(new Error(`Failed to parse Python output: ${parseError.message}`))
        }
      } else {
        console.error(`Python script failed with code ${code}:`, errorOutput)
        reject(new Error(`Python script failed with code ${code}: ${errorOutput}`))
      }
    })
    
    pythonProcess.on('error', (error) => {
      reject(new Error(`Failed to start Python process: ${error.message}`))
    })
  })
}

// Calculate perplexity using statistical analysis
const calculatePerplexity = (text) => {
  try {
    const tokenizer = new natural.WordTokenizer()
    const tokens = tokenizer.tokenize(text.toLowerCase())
    
    if (!tokens || tokens.length < 10) return 50

    // Build word frequency map
    const wordFreq = {}
    const totalWords = tokens.length
    
    tokens.forEach(token => {
      wordFreq[token] = (wordFreq[token] || 0) + 1
    })

    // Calculate entropy-based perplexity approximation
    let entropy = 0
    Object.values(wordFreq).forEach(freq => {
      const probability = freq / totalWords
      entropy -= probability * Math.log2(probability)
    })

    // Convert entropy to perplexity-like score
    // Higher entropy = more unpredictable = more human-like = higher score
    const perplexityScore = Math.pow(2, entropy)
    
    // Normalize to 10-100 range, where higher values indicate more human-like text
    return Math.min(Math.max(perplexityScore * 3, 10), 100)
  } catch (error) {
    console.error('Error calculating perplexity:', error)
    return 50 // Default value
  }
}

// Calculate burstiness (sentence length variation)
const calculateBurstiness = (text) => {
  try {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
    if (sentences.length < 2) return 0.5

    const lengths = sentences.map(s => s.trim().split(/\s+/).length)
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length
    const variance = lengths.reduce((acc, len) => acc + Math.pow(len - mean, 2), 0) / lengths.length
    const stdDev = Math.sqrt(variance)

    // Burstiness formula: (σ - μ) / (σ + μ)
    const burstiness = (stdDev - mean) / (stdDev + mean)
    
    // Normalize to 0-1 range
    return Math.max(0, Math.min(1, (burstiness + 1) / 2))
  } catch (error) {
    console.error('Error calculating burstiness:', error)
    return 0.5
  }
}

// Calculate repetition score
const calculateRepetition = (text) => {
  try {
    const doc = compromise(text)
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
    
    if (sentences.length < 2) return 'Low'

    // Check for repeated phrases (3+ words)
    const phrases = []
    sentences.forEach(sentence => {
      const words = sentence.trim().split(/\s+/)
      for (let i = 0; i <= words.length - 3; i++) {
        const phrase = words.slice(i, i + 3).join(' ').toLowerCase()
        phrases.push(phrase)
      }
    })

    const phraseFreq = {}
    phrases.forEach(phrase => {
      phraseFreq[phrase] = (phraseFreq[phrase] || 0) + 1
    })

    const repeatedPhrases = Object.values(phraseFreq).filter(freq => freq > 1)
    const repetitionRatio = repeatedPhrases.length / phrases.length

    if (repetitionRatio > 0.15) return 'High'
    if (repetitionRatio > 0.08) return 'Moderate'
    return 'Low'
  } catch (error) {
    console.error('Error calculating repetition:', error)
    return 'Moderate'
  }
}

// Calculate vocabulary safety (common vs rare words)
const calculateVocabularySafety = (text) => {
  try {
    const tokenizer = new natural.WordTokenizer()
    const tokens = tokenizer.tokenize(text.toLowerCase())
    
    if (!tokens || tokens.length === 0) return 'Moderate'

    // Common words list (simplified)
    const commonWords = new Set([
      'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
      'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
      'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
      'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their',
      'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go'
    ])

    const commonWordCount = tokens.filter(token => commonWords.has(token)).length
    const commonWordRatio = commonWordCount / tokens.length

    if (commonWordRatio > 0.6) return 'High'
    if (commonWordRatio > 0.4) return 'Moderate'
    return 'Low'
  } catch (error) {
    console.error('Error calculating vocabulary safety:', error)
    return 'Moderate'
  }
}

// Calculate contextual depth
const calculateContextDepth = (text) => {
  try {
    const doc = compromise(text)
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
    
    if (sentences.length < 2) return 0.5

    // Analyze semantic connections between sentences
    let connectionScore = 0
    const totalConnections = sentences.length - 1

    for (let i = 0; i < sentences.length - 1; i++) {
      const current = compromise(sentences[i])
      const next = compromise(sentences[i + 1])

      // Check for shared entities, topics, or concepts
      const currentNouns = current.nouns().out('array')
      const nextNouns = next.nouns().out('array')
      
      const sharedNouns = currentNouns.filter(noun => 
        nextNouns.some(nextNoun => 
          nextNoun.toLowerCase().includes(noun.toLowerCase()) ||
          noun.toLowerCase().includes(nextNoun.toLowerCase())
        )
      )

      // Simple connection scoring
      if (sharedNouns.length > 0) connectionScore += 1
      
      // Check for transition words
      const transitionWords = ['however', 'therefore', 'furthermore', 'moreover', 'additionally', 'consequently']
      const nextText = sentences[i + 1].toLowerCase()
      if (transitionWords.some(word => nextText.includes(word))) {
        connectionScore += 0.5
      }
    }

    return Math.min(1, connectionScore / totalConnections)
  } catch (error) {
    console.error('Error calculating context depth:', error)
    return 0.5
  }
}

// Check for AI-typical patterns
const checkAIPatterns = (text) => {
  const aiIndicators = [
    // Overly formal transitions
    /\b(furthermore|moreover|additionally|consequently|therefore|however)\b/gi,
    // Perfect grammar patterns
    /\b(it is important to note|it should be noted|in conclusion|to summarize)\b/gi,
    // Repetitive sentence starters
    /^(the|this|these|those|it|there)/gim,
    // Overly structured lists
    /(firstly|secondly|thirdly|finally)/gi
  ]
  
  let patternCount = 0
  aiIndicators.forEach(pattern => {
    const matches = text.match(pattern)
    if (matches) patternCount += matches.length
  })
  
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
  return Math.min(patternCount / sentences.length, 1)
}

// Main analysis function using Binoculars
export const analyzeText = async (text) => {
  try {
    console.log('Analyzing text with Binoculars AI detector...')
    
    // Try to use Binoculars first
    try {
      const binocularsResult = await callBinocularsDetector(text)
      console.log('Binoculars analysis successful')
      return binocularsResult.metrics
    } catch (binocularsError) {
      console.warn('Binoculars failed, falling back to statistical analysis:', binocularsError.message)
      
      // Fallback to original statistical methods
      const perplexity = calculatePerplexity(text)
      const burstiness = calculateBurstiness(text)
      const repetitionScore = calculateRepetition(text)
      const vocabularySafety = calculateVocabularySafety(text)
      const contextDepth = calculateContextDepth(text)
      const aiPatterns = checkAIPatterns(text)

      return {
        perplexity: Math.round(perplexity * 10) / 10,
        burstiness: Math.round(burstiness * 100) / 100,
        repetitionScore,
        vocabularySafety,
        contextDepth: Math.round(contextDepth * 100) / 100,
        aiPatterns: Math.round(aiPatterns * 100) / 100
      }
    }
  } catch (error) {
    console.error('Error in analyzeText:', error)
    // Return default values on error
    return {
      perplexity: 25.0,
      burstiness: 0.5,
      repetitionScore: 'Moderate',
      vocabularySafety: 'Moderate',
      contextDepth: 0.6,
      aiPatterns: 0.3
    }
  }
}

// Export Binoculars detector for direct use with adaptive learning
export const getBinocularsAnalysis = async (text) => {
  try {
    const rawResult = await callBinocularsDetector(text)
    
    // Apply adaptive adjustments based on training data
    try {
      const textLength = text.length
      const textComplexity = text.split(/[.!?]+/).length // Simple complexity measure
      const adjustments = await getAdaptiveAdjustments(textLength, textComplexity)
      
      if (adjustments.adjustment !== 0 && adjustments.confidence > 0.3) {
        const adjustedScore = Math.max(0, Math.min(100, rawResult.ai_probability + adjustments.adjustment))
        console.log(`Applied adaptive adjustment: ${adjustments.adjustment} (confidence: ${adjustments.confidence})`)
        
        return {
          ...rawResult,
          ai_probability: Math.round(adjustedScore),
          raw_score: rawResult.ai_probability,
          adjustment_applied: adjustments.adjustment,
          adjustment_confidence: adjustments.confidence
        }
      }
    } catch (adjustmentError) {
      console.warn('Failed to apply adaptive adjustments:', adjustmentError.message)
    }
    
    return rawResult
  } catch (error) {
    throw new Error(`Binoculars analysis failed: ${error.message}`)
  }
}
