# Renegade Application Launcher for Windows
param(
    [switch]$Docker,
    [switch]$Setup,
    [switch]$Help
)

$ErrorActionPreference = "Stop"

function Write-ColorOutput($ForegroundColor) {
    $fc = $host.UI.RawUI.ForegroundColor
    $host.UI.RawUI.ForegroundColor = $ForegroundColor
    if ($args) {
        Write-Output $args
    } else {
        $input | Write-Output
    }
    $host.UI.RawUI.ForegroundColor = $fc
}

function Show-Help {
    Write-ColorOutput Cyan @"
🧠 Renegade AI Platform Launcher

Usage: .\start.ps1 [OPTIONS]

Options:
  -Setup    Run initial setup (install dependencies, pull models)
  -Docker   Start using Docker Compose
  -Help     Show this help message

Examples:
  .\start.ps1 -Setup     # First time setup
  .\start.ps1            # Start normally
  .\start.ps1 -Docker    # Start with Docker

"@
}

function Test-Prerequisites {
    Write-ColorOutput Yellow "📋 Checking prerequisites..."
    
    # Check Node.js
    try {
        $nodeVersion = node --version
        Write-ColorOutput Green "✅ Node.js: $nodeVersion"
    } catch {
        Write-ColorOutput Red "❌ Node.js not found. Please install Node.js 18+"
        exit 1
    }
    
    # Check Ollama
    try {
        ollama --version | Out-Null
        Write-ColorOutput Green "✅ Ollama found"
    } catch {
        Write-ColorOutput Red "❌ Ollama not found. Please install from https://ollama.ai"
        exit 1
    }
    
    # Check if Ollama is running
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:11434/api/tags" -TimeoutSec 5 -ErrorAction Stop
        Write-ColorOutput Green "✅ Ollama service is running"
    } catch {
        Write-ColorOutput Yellow "⚠️  Ollama service not running. Starting it..."
        Start-Process "ollama" -ArgumentList "serve" -WindowStyle Hidden
        Start-Sleep 3
    }
}

function Start-Services {
    Write-ColorOutput Cyan "🚀 Starting Renegade AI Platform..."
    
    # Start backend in new window
    Write-ColorOutput Yellow "Starting backend server..."
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd server; npm run dev"
    
    # Wait a moment for backend to start
    Start-Sleep 3
    
    # Start frontend in new window
    Write-ColorOutput Yellow "Starting frontend server..."
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd client; npm run dev"
    
    # Wait for services to start
    Start-Sleep 5
    
    Write-ColorOutput Green "✅ Services started!"
    Write-ColorOutput Cyan "📖 Opening browser..."
    
    # Open browser
    Start-Process "http://localhost:3000"
    
    Write-ColorOutput Green @"

🎉 Renegade is now running!

Frontend: http://localhost:3000
Backend:  http://localhost:5000
Health:   http://localhost:5000/api/health

Press Ctrl+C in the terminal windows to stop the services.
"@
}

function Start-Docker {
    Write-ColorOutput Cyan "🐳 Starting with Docker Compose..."
    
    if (-not (Get-Command docker-compose -ErrorAction SilentlyContinue)) {
        Write-ColorOutput Red "❌ Docker Compose not found. Please install Docker Desktop."
        exit 1
    }
    
    docker-compose up --build
}

function Run-Setup {
    Write-ColorOutput Cyan "🔧 Running initial setup..."
    
    if (Test-Path "scripts/setup.js") {
        node scripts/setup.js
    } else {
        Write-ColorOutput Yellow "Setup script not found. Running manual setup..."
        
        # Install dependencies
        Write-ColorOutput Yellow "📦 Installing dependencies..."
        npm install
        Set-Location server
        npm install
        Set-Location ../client
        npm install
        Set-Location ..
        
        # Pull models
        Write-ColorOutput Yellow "🤖 Pulling Ollama models..."
        ollama pull llama3
        ollama pull mistral
        
        Write-ColorOutput Green "✅ Setup completed!"
    }
}

# Main execution
if ($Help) {
    Show-Help
    exit 0
}

if ($Setup) {
    Run-Setup
    exit 0
}

if ($Docker) {
    Start-Docker
    exit 0
}

# Normal startup
Test-Prerequisites
Start-Services
