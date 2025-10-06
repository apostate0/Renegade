import { callOllama } from '../services/ollamaService.js'
import { analyzeText } from '../services/detectionService.js'
import { generateFiles } from '../services/fileService.js'
import { saveSession } from '../services/supabaseService.js'

export const humanizeContent = async (req, res) => {
  try {
    const { text } = req.body

    // Validate input
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Text is required for humanization' })
    }

    if (text.length < 50) {
      return res.status(400).json({ message: 'Text must be at least 50 characters long for effective humanization' })
    }

    console.log('Analyzing text before humanization...')

    // Analyze original text metrics
    const beforeMetrics = await analyzeText(text)

    console.log('Humanizing content with Ollama...')

    // Create humanization prompt
    const humanizePrompt = `You are an expert text humanizer. Your task is to rewrite the following AI-generated text to make it sound more natural, human-like, and engaging while preserving the original meaning and key information.

Focus on:
1. INCREASING PERPLEXITY: Use more varied, less predictable word choices and sentence structures
2. ENHANCING BURSTINESS: Vary sentence lengths dramatically - mix short, punchy sentences with longer, more complex ones
3. ADDING NATURAL IMPERFECTIONS: Include slight grammatical variations, natural pauses, and human-like transitions
4. REDUCING REPETITION: Eliminate repetitive patterns and phrases, use diverse vocabulary
5. IMPROVING CONTEXTUAL DEPTH: Add subtle personal touches, examples, or insights that show deeper understanding
6. USING NATURAL VOCABULARY: Replace overly formal or "safe" words with more natural, conversational alternatives

Original text to humanize:
"${text}"

Please rewrite this text to sound authentically human while maintaining all the important information and overall meaning. Make it engaging and natural:`;

    const humanizedText = await callOllama(humanizePrompt, 'llama3.1:latest')

    if (!humanizedText) {
      return res.status(500).json({ message: 'Failed to humanize content' })
    }

    console.log('Analyzing humanized text metrics...')

    // Analyze humanized text metrics
    const afterMetrics = await analyzeText(humanizedText)

    // Generate downloadable files
    const downloadUrls = await generateFiles(humanizedText, 'humanized_content')

    const results = {
      humanized_text: humanizedText,
      metric_improvements: {
        perplexity: {
          before: beforeMetrics.perplexity,
          after: afterMetrics.perplexity
        },
        burstiness: {
          before: beforeMetrics.burstiness,
          after: afterMetrics.burstiness
        },
        context_depth: {
          before: beforeMetrics.contextDepth,
          after: afterMetrics.contextDepth
        }
      },
      download_urls: downloadUrls
    }

    // Save session data
    await saveSession({
      type: 'humanize',
      input: { text },
      output: results,
      timestamp: new Date()
    })

    res.json(results)

  } catch (error) {
    console.error('Error humanizing content:', error)
    res.status(500).json({ 
      message: 'Failed to humanize content',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}
