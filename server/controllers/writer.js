import { callOllama } from '../services/ollamaService.js'
import { generateFiles } from '../services/fileService.js'
import { saveSession } from '../services/supabaseService.js'

export const generateContent = async (req, res) => {
  try {
    const {
      topic,
      academic_level = 'Undergraduate',
      assignment_type = 'Essay',
      word_count = 1000,
      style = 'Academic',
      citation_style = 'APA',
      notes = ''
    } = req.body

    // Validate required fields
    if (!topic || !topic.trim()) {
      return res.status(400).json({ message: 'Topic is required' })
    }

    if (word_count < 100 || word_count > 10000) {
      return res.status(400).json({ message: 'Word count must be between 100 and 10000' })
    }

    // Create prompt for content generation
    const prompt = `You are an expert academic writer. Generate a high-quality ${assignment_type.toLowerCase()} on the following topic:

Topic: ${topic}

Requirements:
- Academic Level: ${academic_level}
- Assignment Type: ${assignment_type}
- Target Word Count: ${word_count} words
- Writing Style: ${style}
- Citation Style: ${citation_style}
${notes ? `- Additional Notes: ${notes}` : ''}

Please write a comprehensive, well-structured ${assignment_type.toLowerCase()} that:
1. Has a clear introduction, body, and conclusion
2. Uses appropriate academic language and tone
3. Includes relevant examples and analysis
4. Follows proper ${citation_style} formatting guidelines
5. Meets the specified word count target
6. Demonstrates critical thinking and depth of understanding

Begin writing the ${assignment_type.toLowerCase()} now:`

    console.log('Generating content with Ollama...')
    
    // Call Ollama to generate content
    const generatedText = await callOllama(prompt, 'llama3.1:latest')
    
    if (!generatedText) {
      return res.status(500).json({ message: 'Failed to generate content' })
    }

    // Generate downloadable files
    const downloadUrls = await generateFiles(generatedText, 'generated_content')

    // Save session data
    await saveSession({
      type: 'write',
      input: req.body,
      output: generatedText,
      timestamp: new Date()
    })

    res.json({
      status: 'success',
      generated_text: generatedText,
      download_urls: downloadUrls
    })

  } catch (error) {
    console.error('Error generating content:', error)
    res.status(500).json({ 
      message: 'Failed to generate content',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    })
  }
}
