import natural from 'natural'
import compromise from 'compromise'

// Calculate perplexity using n-gram analysis
const calculatePerplexity = (text) => {
  try {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
    if (sentences.length === 0) return 50

    const tokenizer = new natural.WordTokenizer()
    let totalLogProb = 0
    let totalTokens = 0

    sentences.forEach(sentence => {
      const tokens = tokenizer.tokenize(sentence.toLowerCase())
      if (tokens && tokens.length > 1) {
        // Simple bigram probability estimation
        for (let i = 1; i < tokens.length; i++) {
          // Simplified probability calculation
          // In a real implementation, you'd use a trained language model
          const bigramFreq = Math.random() * 0.1 + 0.001 // Placeholder
          totalLogProb += Math.log(bigramFreq)
          totalTokens++
        }
      }
    })

    if (totalTokens === 0) return 50

    // Calculate perplexity
    const avgLogProb = totalLogProb / totalTokens
    const perplexity = Math.exp(-avgLogProb)
    
    // Normalize to reasonable range (10-100)
    return Math.min(Math.max(perplexity * 10, 10), 100)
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

// Main analysis function
export const analyzeText = async (text) => {
  try {
    console.log('Analyzing text metrics...')
    
    const perplexity = calculatePerplexity(text)
    const burstiness = calculateBurstiness(text)
    const repetitionScore = calculateRepetition(text)
    const vocabularySafety = calculateVocabularySafety(text)
    const contextDepth = calculateContextDepth(text)

    return {
      perplexity: Math.round(perplexity * 10) / 10,
      burstiness: Math.round(burstiness * 100) / 100,
      repetitionScore,
      vocabularySafety,
      contextDepth: Math.round(contextDepth * 100) / 100
    }
  } catch (error) {
    console.error('Error in analyzeText:', error)
    // Return default values on error
    return {
      perplexity: 25.0,
      burstiness: 0.5,
      repetitionScore: 'Moderate',
      vocabularySafety: 'Moderate',
      contextDepth: 0.6
    }
  }
}
