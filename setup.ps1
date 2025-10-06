# Renegade Setup Script for Windows PowerShell
Write-Host "🧠 Setting up Renegade AI Platform..." -ForegroundColor Cyan

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed. Please install Node.js 18+ first." -ForegroundColor Red
    Write-Host "Visit: https://nodejs.org" -ForegroundColor Yellow
    exit 1
}

# Check if Ollama is installed
try {
    $ollamaVersion = ollama --version
    Write-Host "✅ Ollama found: $ollamaVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Ollama is not installed. Please install Ollama first." -ForegroundColor Red
    Write-Host "Visit: https://ollama.ai" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Prerequisites check passed" -ForegroundColor Green

# Install root dependencies first
Write-Host "📦 Installing root dependencies..." -ForegroundColor Yellow
try {
    npm install
    Write-Host "✅ Root dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to install root dependencies" -ForegroundColor Red
    exit 1
}

# Install backend dependencies
Write-Host "📦 Installing backend dependencies..." -ForegroundColor Yellow
Set-Location server
try {
    npm install
    Write-Host "✅ Backend dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to install backend dependencies" -ForegroundColor Red
    exit 1
}

# Create environment file
if (-not (Test-Path ".env")) {
    Write-Host "📝 Creating environment file..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "⚠️  Please edit server/.env with your configuration" -ForegroundColor Yellow
}

Set-Location ..

# Install frontend dependencies
Write-Host "📦 Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location client
try {
    npm install
    Write-Host "✅ Frontend dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to install frontend dependencies" -ForegroundColor Red
    exit 1
}

Set-Location ..

# Pull required Ollama models
Write-Host "🤖 Pulling Ollama models..." -ForegroundColor Yellow
try {
    ollama pull llama3
    Write-Host "✅ llama3 model downloaded" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Failed to pull llama3 model. You may need to install it manually." -ForegroundColor Yellow
}

try {
    ollama pull mistral
    Write-Host "✅ mistral model downloaded" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Failed to pull mistral model. You may need to install it manually." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ Setup completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 To start the application:" -ForegroundColor Cyan
Write-Host "1. Start MongoDB (if not using Docker)" -ForegroundColor White
Write-Host "2. Start Ollama: ollama serve" -ForegroundColor White
Write-Host "3. Start backend: cd server; npm run dev" -ForegroundColor White
Write-Host "4. Start frontend: cd client; npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "Or use Docker Compose: docker-compose up" -ForegroundColor White
Write-Host ""
Write-Host "📖 Visit http://localhost:3000 to access the application" -ForegroundColor Cyan
