import { spawn } from 'child_process'

export const callOllama = async (prompt, model = 'llama3', options = {}) => {
  return new Promise((resolve, reject) => {
    try {
      console.log(`Calling Ollama with model: ${model}`)
      
      // Default options
      const defaultOptions = {
        temperature: 0.7,
        max_tokens: 4000,
        top_p: 0.9,
        ...options
      }

      // Spawn ollama process
      const ollama = spawn('ollama', ['run', model], {
        stdio: ['pipe', 'pipe', 'pipe']
      })

      let output = ''
      let errorOutput = ''

      // Handle stdout
      ollama.stdout.on('data', (data) => {
        output += data.toString()
      })

      // Handle stderr
      ollama.stderr.on('data', (data) => {
        errorOutput += data.toString()
      })

      // Handle process completion
      ollama.on('close', (code) => {
        if (code === 0) {
          // Clean up the output (remove any system messages)
          const cleanOutput = output
            .replace(/^.*?>>> .*?\n/gm, '') // Remove prompt echoes
            .replace(/^.*?pulling manifest.*?\n/gim, '') // Remove pulling messages
            .replace(/^.*?verifying sha256.*?\n/gim, '') // Remove verification messages
            .replace(/^.*?writing manifest.*?\n/gim, '') // Remove writing messages
            .replace(/^.*?removing any unused layers.*?\n/gim, '') // Remove cleanup messages
            .replace(/^.*?success.*?\n/gim, '') // Remove success messages
            .trim()

          resolve(cleanOutput || 'No content generated')
        } else {
          console.error('Ollama process error:', errorOutput)
          reject(new Error(`Ollama process failed with code ${code}: ${errorOutput}`))
        }
      })

      // Handle process error
      ollama.on('error', (error) => {
        console.error('Failed to start Ollama process:', error)
        reject(new Error(`Failed to start Ollama: ${error.message}`))
      })

      // Send prompt to ollama
      ollama.stdin.write(prompt + '\n')
      ollama.stdin.end()

      // Set timeout
      const timeout = setTimeout(() => {
        ollama.kill()
        reject(new Error('Ollama request timed out'))
      }, 120000) // 2 minutes timeout

      ollama.on('close', () => {
        clearTimeout(timeout)
      })

    } catch (error) {
      console.error('Error in callOllama:', error)
      reject(error)
    }
  })
}

// Test Ollama connection
export const testOllamaConnection = async () => {
  try {
    const response = await callOllama('Hello, are you working?', 'llama3')
    console.log('Ollama connection test successful')
    return true
  } catch (error) {
    console.error('Ollama connection test failed:', error.message)
    return false
  }
}

// List available models
export const listOllamaModels = async () => {
  return new Promise((resolve, reject) => {
    const ollama = spawn('ollama', ['list'])
    
    let output = ''
    let errorOutput = ''

    ollama.stdout.on('data', (data) => {
      output += data.toString()
    })

    ollama.stderr.on('data', (data) => {
      errorOutput += data.toString()
    })

    ollama.on('close', (code) => {
      if (code === 0) {
        const models = output
          .split('\n')
          .slice(1) // Skip header
          .filter(line => line.trim())
          .map(line => line.split(/\s+/)[0])
          .filter(model => model && !model.includes('NAME'))
        
        resolve(models)
      } else {
        reject(new Error(`Failed to list models: ${errorOutput}`))
      }
    })

    ollama.on('error', (error) => {
      reject(new Error(`Failed to execute ollama list: ${error.message}`))
    })
  })
}
