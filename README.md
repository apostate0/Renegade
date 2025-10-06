# 🧠 Renegade — AI Writing, Detection & Humanization Platform

Renegade is a comprehensive AI-powered platform built on the MERN stack that provides three core functionalities: content generation, AI detection, and text humanization. The platform leverages Ollama for local AI model inference, ensuring privacy and reliability.

## 🚀 Features

- **✍️ Write**: Generate high-quality academic content with customizable parameters
- **🔍 Detect**: Analyze text to determine AI vs human authorship using advanced metrics
- **🧑‍💻 Humanize**: Transform AI-generated content to sound more natural and human-like
- **📁 Export**: Download content in PDF, DOCX, and TXT formats
- **🔒 Privacy**: Local processing with Ollama ensures your data stays private

## 🛠️ Tech Stack

### Frontend
- **React** with Vite
- **Tailwind CSS** for styling
- **Redux Toolkit** for state management
- **Framer Motion** for animations
- **Axios** for API calls

### Backend
- **Node.js** with Express
- **MongoDB** for data storage
- **Ollama** for AI model inference
- **Natural** for text analysis
- **PDFKit** and **docx** for file generation

## 📋 Prerequisites

Before running the application, ensure you have:

1. **Node.js** (v18 or higher)
2. **MongoDB** (local or cloud instance)
3. **Ollama** installed with required models
4. **Git** for version control

### Installing Ollama

1. Install Ollama from [https://ollama.ai](https://ollama.ai)
2. Pull required models:
   ```bash
   ollama pull llama3
   ollama pull mistral
   ```

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd renegade
```

### 2. Setup Backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

### 3. Setup Frontend
```bash
cd ../client
npm install
npm run dev
```

### 4. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Health Check: http://localhost:5000/api/health

## 📁 Project Structure

```
renegade/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── store/          # Redux store and slices
│   │   └── styles/         # CSS and styling
│   └── public/
├── server/                 # Express backend
│   ├── controllers/        # Route controllers
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   ├── models/             # Database models
│   └── utils/              # Utility functions
└── models/                 # Ollama model configs
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the server directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/renegade
OLLAMA_HOST=http://localhost:11434
OLLAMA_DEFAULT_MODEL=llama3
CORS_ORIGIN=http://localhost:3000
```

### Ollama Models

The platform supports multiple models for different tasks:

- **Writing**: `llama3`, `mistral`, `mixtral`
- **Detection**: `llama3` + statistical analysis
- **Humanization**: `llama3`, `phi3`

## 📊 API Endpoints

### Write Content
```http
POST /api/write
Content-Type: application/json

{
  "topic": "Impact of AI on Education",
  "academic_level": "Undergraduate",
  "assignment_type": "Essay",
  "word_count": 1500,
  "style": "Academic",
  "citation_style": "APA",
  "notes": "Include recent examples"
}
```

### Detect AI Content
```http
POST /api/detect
Content-Type: application/json

{
  "text": "Your text to analyze..."
}
```

### Humanize Content
```http
POST /api/humanize
Content-Type: application/json

{
  "text": "AI-generated text to humanize..."
}
```

## 🧪 Development

### Running Tests
```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

### Code Formatting
```bash
# Format code
npm run format

# Lint code
npm run lint
```

## 🚀 Deployment

### Using Docker
```bash
# Build and run with Docker Compose
docker-compose up --build
```

### Manual Deployment
1. Build the frontend:
   ```bash
   cd client
   npm run build
   ```

2. Deploy backend to your preferred platform (Railway, Render, etc.)
3. Configure environment variables
4. Ensure Ollama is available on the deployment server

## 🔍 Detection Metrics

The AI detection system analyzes multiple linguistic features:

- **Perplexity**: Measures text predictability
- **Burstiness**: Analyzes sentence length variation
- **Context Depth**: Evaluates semantic coherence
- **Repetition**: Detects repetitive patterns
- **Vocabulary Safety**: Measures word choice diversity

## 🎯 Humanization Process

The humanization engine improves text by:

1. **Increasing Perplexity**: More varied word choices
2. **Enhancing Burstiness**: Varied sentence structures
3. **Adding Natural Imperfections**: Human-like variations
4. **Reducing Repetition**: Diverse vocabulary usage
5. **Improving Context**: Better semantic flow

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

If you encounter any issues:

1. Check the [Issues](https://github.com/your-repo/issues) page
2. Ensure Ollama is running and models are installed
3. Verify MongoDB connection
4. Check environment variables

## 🔮 Roadmap

- [ ] User authentication and profiles
- [ ] Advanced model fine-tuning
- [ ] Real-time collaboration
- [ ] Plagiarism detection integration
- [ ] Mobile application
- [ ] API rate limiting and quotas

---

Built with ❤️ using the MERN stack and Ollama
