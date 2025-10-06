import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const testPythonDetector = async (text) => {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, 'python-services', 'lightweight_detector.py')
    console.log('Testing Python script at:', pythonScript)
    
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
      console.log(`Exit code: ${code}`)
      console.log('Output:', output)
      console.log('Error:', errorOutput)
      
      if (code === 0) {
        try {
          const result = JSON.parse(output.trim())
          resolve(result)
        } catch (e) {
          reject(e)
        }
      } else {
        reject(new Error(`Python failed: ${errorOutput}`))
      }
    })
    
    pythonProcess.on('error', (error) => {
      console.log('Process error:', error)
      reject(error)
    })
  })
}

// Test it
const testText = "Phones have become an essential part of modern life, serving far more than their original purpose of making calls."

testPythonDetector(testText)
  .then(result => {
    console.log('SUCCESS:', result)
  })
  .catch(error => {
    console.log('ERROR:', error)
  })
