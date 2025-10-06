#!/usr/bin/env node

const { spawn, exec } = require('child_process')
const fs = require('fs')
const path = require('path')

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
}

const log = (message, color = colors.reset) => {
  console.log(`${color}${message}${colors.reset}`)
}

const checkCommand = (command) => {
  return new Promise((resolve) => {
    exec(`${command} --version`, (error) => {
      resolve(!error)
    })
  })
}

const runCommand = (command, cwd = process.cwd()) => {
  return new Promise((resolve, reject) => {
    const child = spawn(command, { shell: true, cwd, stdio: 'inherit' })
    child.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`Command failed with code ${code}`))
    })
  })
}

const setup = async () => {
  log('🧠 Setting up Renegade AI Platform...', colors.cyan)
  
  // Check prerequisites
  log('\n📋 Checking prerequisites...', colors.yellow)
  
  const nodeInstalled = await checkCommand('node')
  if (!nodeInstalled) {
    log('❌ Node.js is not installed. Please install Node.js 18+', colors.red)
    process.exit(1)
  }
  log('✅ Node.js found', colors.green)
  
  const ollamaInstalled = await checkCommand('ollama')
  if (!ollamaInstalled) {
    log('❌ Ollama is not installed. Please install from https://ollama.ai', colors.red)
    process.exit(1)
  }
  log('✅ Ollama found', colors.green)
  
  // Install dependencies
  log('\n📦 Installing dependencies...', colors.yellow)
  
  try {
    log('Installing root dependencies...', colors.blue)
    await runCommand('npm install')
    
    log('Installing server dependencies...', colors.blue)
    await runCommand('npm install', path.join(process.cwd(), 'server'))
    
    log('Installing client dependencies...', colors.blue)
    await runCommand('npm install', path.join(process.cwd(), 'client'))
    
    log('✅ All dependencies installed', colors.green)
  } catch (error) {
    log(`❌ Failed to install dependencies: ${error.message}`, colors.red)
    process.exit(1)
  }
  
  // Create environment file
  const envPath = path.join(process.cwd(), 'server', '.env')
  const envExamplePath = path.join(process.cwd(), 'server', '.env.example')
  
  if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
    log('\n📝 Creating environment file...', colors.yellow)
    fs.copyFileSync(envExamplePath, envPath)
    log('⚠️  Please edit server/.env with your configuration', colors.yellow)
  }
  
  // Pull Ollama models
  log('\n🤖 Pulling Ollama models...', colors.yellow)
  
  try {
    log('Pulling llama3 model...', colors.blue)
    await runCommand('ollama pull llama3')
    log('✅ llama3 model downloaded', colors.green)
  } catch (error) {
    log('⚠️  Failed to pull llama3 model. You may need to install it manually.', colors.yellow)
  }
  
  try {
    log('Pulling mistral model...', colors.blue)
    await runCommand('ollama pull mistral')
    log('✅ mistral model downloaded', colors.green)
  } catch (error) {
    log('⚠️  Failed to pull mistral model. You may need to install it manually.', colors.yellow)
  }
  
  // Final instructions
  log('\n✅ Setup completed successfully!', colors.green)
  log('\n🚀 To start the application:', colors.cyan)
  log('1. Start MongoDB (if not using Docker)', colors.reset)
  log('2. Start Ollama: ollama serve', colors.reset)
  log('3. Start the application: npm run dev', colors.reset)
  log('\nOr use Docker Compose: docker-compose up', colors.reset)
  log('\n📖 Visit http://localhost:3000 to access the application', colors.cyan)
}

setup().catch((error) => {
  log(`❌ Setup failed: ${error.message}`, colors.red)
  process.exit(1)
})
