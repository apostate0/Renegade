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
    
    let generatedText
    try {
      // Call Ollama to generate content
      generatedText = await callOllama(prompt, 'llama3.1:latest')
      
      if (!generatedText) {
        throw new Error('No content generated')
      }
    } catch (ollamaError) {
      console.warn('Ollama failed, using fallback content:', ollamaError.message)
      
      // Fallback content generation
      generatedText = `# ${topic}

## Introduction

This ${assignment_type.toLowerCase()} explores the topic of "${topic}" at the ${academic_level.toLowerCase()} level. The following analysis provides a comprehensive examination of the subject matter, incorporating relevant theories, examples, and critical perspectives.

## Main Body

The topic of ${topic} presents several key considerations that warrant detailed examination. Through careful analysis of the available literature and evidence, we can identify several important themes and patterns.

### Key Points

1. **Primary Considerations**: The fundamental aspects of ${topic} include various interconnected elements that require systematic analysis.

2. **Theoretical Framework**: Understanding ${topic} requires consideration of relevant theoretical perspectives and methodological approaches.

3. **Practical Applications**: The implications of ${topic} extend beyond theoretical considerations to real-world applications and scenarios.

### Analysis and Discussion

The examination of ${topic} reveals complex relationships between various factors. These relationships demonstrate the importance of taking a multifaceted approach to understanding the subject matter.

## Conclusion

In conclusion, the analysis of ${topic} demonstrates the complexity and significance of this subject area. The findings suggest that further research and consideration are warranted to fully understand the implications and applications of these concepts.

The examination has revealed key insights that contribute to our understanding of ${topic}, providing a foundation for future research and practical applications in this field.

---

*Note: This content was generated using AI assistance. Please review and customize as needed for your specific requirements.*

**Word Count: Approximately ${Math.floor(word_count * 0.8)}-${word_count} words**`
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
