# 🚀 Renegade Installation Guide

This guide will help you set up and run the Renegade AI Platform on your local machine.

## 📋 Prerequisites

Before installing Renegade, ensure you have the following installed:

### Required Software
1. **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
2. **MongoDB** (v6 or higher) - [Download](https://www.mongodb.com/try/download/community) or use Docker
3. **Ollama** - [Download](https://ollama.ai/)
4. **Git** - [Download](https://git-scm.com/)

### Optional (for Docker deployment)
- **Docker Desktop** - [Download](https://www.docker.com/products/docker-desktop/)

## 🛠️ Installation Methods

### Method 1: Quick Setup (Recommended)

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd renegade
   ```

2. **Run the setup script:**
   
   **Windows (PowerShell):**
   ```powershell
   .\setup.ps1
   ```
   
   **Linux/macOS:**
   ```bash
   chmod +x setup.sh
   ./setup.sh
   ```
   
   **Node.js (Cross-platform):**
   ```bash
   npm run setup
   ```

3. **Configure environment:**
   - Edit `server/.env` with your settings
   - Default MongoDB URI: `mongodb://localhost:27017/renegade`

4. **Start the application:**
   
   **Windows:**
   ```powershell
   .\start.ps1
   ```
   
   **Linux/macOS:**
   ```bash
   npm run dev
   ```

### Method 2: Manual Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd renegade
   npm install
   cd server && npm install
   cd ../client && npm install
   cd ..
   ```

2. **Setup environment:**
   ```bash
   cd server
   cp .env.example .env
   # Edit .env with your configuration
   cd ..
   ```

3. **Install Ollama models:**
   ```bash
   ollama pull llama3
   ollama pull mistral
   ```

4. **Start services:**
   ```bash
   # Terminal 1: Start Ollama
   ollama serve
   
   # Terminal 2: Start MongoDB (if not using Docker)
   mongod
   
   # Terminal 3: Start backend
   cd server && npm run dev
   
   # Terminal 4: Start frontend
   cd client && npm run dev
   ```

### Method 3: Docker Deployment

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd renegade
   ```

2. **Start with Docker Compose:**
   ```bash
   docker-compose up --build
   ```

3. **Pull Ollama models (after containers are running):**
   ```bash
   docker exec -it renegade-ollama ollama pull llama3
   docker exec -it renegade-ollama ollama pull mistral
   ```

## 🔧 Configuration

### Environment Variables

Edit `server/.env` with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/renegade

# Ollama Configuration
OLLAMA_HOST=http://localhost:11434
OLLAMA_DEFAULT_MODEL=llama3

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

### Ollama Models

The platform requires these models:
- **llama3** (primary model for all tasks)
- **mistral** (alternative for content generation)

Install them with:
```bash
ollama pull llama3
ollama pull mistral
```

## 🚀 Starting the Application

### Development Mode

1. **Start all services:**
   ```bash
   npm run dev
   ```

2. **Or start individually:**
   ```bash
   # Backend
   cd server && npm run dev
   
   # Frontend
   cd client && npm run dev
   ```

### Production Mode

1. **Build the frontend:**
   ```bash
   cd client && npm run build
   ```

2. **Start the backend:**
   ```bash
   cd server && npm start
   ```

## 🌐 Accessing the Application

Once running, access the application at:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/api/health

## 🔍 Troubleshooting

### Common Issues

1. **Ollama not found:**
   - Install Ollama from https://ollama.ai
   - Ensure it's in your system PATH

2. **MongoDB connection failed:**
   - Start MongoDB service: `mongod`
   - Or use Docker: `docker run -d -p 27017:27017 mongo:7`

3. **Port already in use:**
   - Change ports in `.env` file
   - Kill existing processes: `lsof -ti:3000 | xargs kill`

4. **Models not downloading:**
   - Check internet connection
   - Manually pull: `ollama pull llama3`

5. **Dependencies installation failed:**
   - Clear cache: `npm cache clean --force`
   - Delete node_modules and reinstall

### Logs and Debugging

- **Backend logs:** Check the terminal running the server
- **Frontend logs:** Check browser developer console
- **Docker logs:** `docker-compose logs -f`

## 📊 System Requirements

### Minimum Requirements
- **RAM:** 8GB (16GB recommended)
- **Storage:** 10GB free space
- **CPU:** 4 cores (for Ollama models)
- **Network:** Internet connection for model downloads

### Recommended Requirements
- **RAM:** 16GB or more
- **Storage:** 20GB+ free space
- **CPU:** 8+ cores
- **GPU:** NVIDIA GPU for faster inference (optional)

## 🔄 Updates

To update Renegade:

1. **Pull latest changes:**
   ```bash
   git pull origin main
   ```

2. **Update dependencies:**
   ```bash
   npm run install:all
   ```

3. **Update models:**
   ```bash
   ollama pull llama3
   ollama pull mistral
   ```

## 🆘 Getting Help

If you encounter issues:

1. Check this installation guide
2. Review the [README.md](README.md)
3. Check the [Issues](https://github.com/your-repo/issues) page
4. Ensure all prerequisites are installed
5. Verify environment configuration

## 🎯 Next Steps

After installation:

1. **Test the Write feature** - Generate some academic content
2. **Try the Detect feature** - Analyze AI vs human text
3. **Use the Humanize feature** - Transform AI content
4. **Explore the API** - Check the health endpoint
5. **Customize settings** - Modify prompts and parameters

Enjoy using Renegade! 🧠✨
