// Input validation utilities

export const validateWriteInput = (data) => {
  const errors = []
  
  if (!data.topic || typeof data.topic !== 'string' || data.topic.trim().length === 0) {
    errors.push('Topic is required and must be a non-empty string')
  }
  
  if (data.topic && data.topic.length > 1000) {
    errors.push('Topic must be less than 1000 characters')
  }
  
  if (data.word_count && (typeof data.word_count !== 'number' || data.word_count < 100 || data.word_count > 10000)) {
    errors.push('Word count must be a number between 100 and 10000')
  }
  
  const validAcademicLevels = ['High School', 'Undergraduate', 'Graduate', 'PhD']
  if (data.academic_level && !validAcademicLevels.includes(data.academic_level)) {
    errors.push('Invalid academic level')
  }
  
  const validAssignmentTypes = ['Essay', 'Research Paper', 'Report', 'Analysis', 'Review']
  if (data.assignment_type && !validAssignmentTypes.includes(data.assignment_type)) {
    errors.push('Invalid assignment type')
  }
  
  const validStyles = ['Academic', 'Analytical', 'Descriptive', 'Argumentative', 'Narrative']
  if (data.style && !validStyles.includes(data.style)) {
    errors.push('Invalid writing style')
  }
  
  const validCitationStyles = ['APA', 'MLA', 'Chicago', 'Harvard', 'IEEE']
  if (data.citation_style && !validCitationStyles.includes(data.citation_style)) {
    errors.push('Invalid citation style')
  }
  
  return errors
}

export const validateDetectInput = (data) => {
  const errors = []
  
  if (!data.text || typeof data.text !== 'string' || data.text.trim().length === 0) {
    errors.push('Text is required and must be a non-empty string')
  }
  
  if (data.text && data.text.length < 50) {
    errors.push('Text must be at least 50 characters long for accurate analysis')
  }
  
  if (data.text && data.text.length > 50000) {
    errors.push('Text must be less than 50,000 characters')
  }
  
  return errors
}

export const validateHumanizeInput = (data) => {
  const errors = []
  
  if (!data.text || typeof data.text !== 'string' || data.text.trim().length === 0) {
    errors.push('Text is required and must be a non-empty string')
  }
  
  if (data.text && data.text.length < 50) {
    errors.push('Text must be at least 50 characters long for effective humanization')
  }
  
  if (data.text && data.text.length > 50000) {
    errors.push('Text must be less than 50,000 characters')
  }
  
  return errors
}

export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input
  
  // Remove potentially harmful characters
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim()
}
