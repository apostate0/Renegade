#!/bin/bash

# Renegade Setup Script
echo "🧠 Setting up Renegade AI Platform..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if MongoDB is running
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB not found. Please install MongoDB or use Docker Compose."
fi

# Check if Ollama is installed
if ! command -v ollama &> /dev/null; then
    echo "❌ Ollama is not installed. Please install Ollama first."
    echo "Visit: https://ollama.ai"
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd server
npm install
if [ $? -ne 0 ]; then
    echo "❌ Failed to install backend dependencies"
    exit 1
fi

# Create environment file
if [ ! -f .env ]; then
    echo "📝 Creating environment file..."
    cp .env.example .env
    echo "⚠️  Please edit server/.env with your configuration"
fi

cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd client
npm install
if [ $? -ne 0 ]; then
    echo "❌ Failed to install frontend dependencies"
    exit 1
fi

cd ..

# Pull required Ollama models
echo "🤖 Pulling Ollama models..."
ollama pull llama3
if [ $? -ne 0 ]; then
    echo "⚠️  Failed to pull llama3 model. You may need to install it manually."
fi

ollama pull mistral
if [ $? -ne 0 ]; then
    echo "⚠️  Failed to pull mistral model. You may need to install it manually."
fi

echo "✅ Setup completed successfully!"
echo ""
echo "🚀 To start the application:"
echo "1. Start MongoDB (if not using Docker)"
echo "2. Start Ollama: ollama serve"
echo "3. Start backend: cd server && npm run dev"
echo "4. Start frontend: cd client && npm run dev"
echo ""
echo "Or use Docker Compose: docker-compose up"
echo ""
echo "📖 Visit http://localhost:3000 to access the application"
