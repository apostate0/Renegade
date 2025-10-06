import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { PenTool, Search, Users, ArrowRight, Zap, Shield, Brain } from 'lucide-react'

const Home = () => {
  const features = [
    {
      icon: PenTool,
      title: 'Write',
      description: 'Generate high-quality academic content with AI assistance',
      path: '/write',
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: Search,
      title: 'Detect',
      description: 'Analyze text to determine if it was AI-generated or human-written',
      path: '/detect',
      color: 'from-green-500 to-green-600'
    },
    {
      icon: Users,
      title: 'Humanize',
      description: 'Transform AI content to sound more natural and human-like',
      path: '/humanize',
      color: 'from-purple-500 to-purple-600'
    }
  ]

  const benefits = [
    {
      icon: Zap,
      title: 'Lightning Fast',
      description: 'Powered by local Ollama models for instant results'
    },
    {
      icon: Shield,
      title: 'Privacy First',
      description: 'Your content stays private with local processing'
    },
    {
      icon: Brain,
      title: 'Advanced AI',
      description: 'Sophisticated detection and humanization algorithms'
    }
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-16"
      >
        <div className="mb-6">
          <div className="inline-flex items-center space-x-2 bg-primary-100 text-primary-700 px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Zap size={16} />
            <span>AI-Powered Writing Platform</span>
          </div>
        </div>
        
        <h1 className="text-5xl md:text-6xl font-bold mb-6">
          <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent">
            Renegade
          </span>
        </h1>
        
        <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
          The ultimate AI platform for writing, detecting, and humanizing content. 
          Create academic-quality text, analyze AI patterns, and transform content 
          to sound naturally human.
        </p>
        
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-block"
        >
          <Link
            to="/write"
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-2"
          >
            <span>Get Started</span>
            <ArrowRight size={20} />
          </Link>
        </motion.div>
      </motion.div>

      {/* Features Grid */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="grid md:grid-cols-3 gap-8 mb-16"
      >
        {features.map((feature, index) => {
          const Icon = feature.icon
          return (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 * index }}
              whileHover={{ y: -5 }}
              className="group"
            >
              <Link to={feature.path}>
                <div className="card hover:shadow-xl transition-all duration-300 group-hover:border-gray-300">
                  <div className={`w-12 h-12 bg-gradient-to-r ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                    <Icon className="text-white" size={24} />
                  </div>
                  
                  <h3 className="text-xl font-semibold mb-3 group-hover:text-primary-600 transition-colors">
                    {feature.title}
                  </h3>
                  
                  <p className="text-gray-600 mb-4 leading-relaxed">
                    {feature.description}
                  </p>
                  
                  <div className="flex items-center text-primary-600 font-medium group-hover:translate-x-1 transition-transform">
                    <span>Learn more</span>
                    <ArrowRight size={16} className="ml-1" />
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </motion.div>

      {/* Benefits Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8 md:p-12"
      >
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Why Choose Renegade?</h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Built with cutting-edge AI technology and privacy-first principles
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon
            return (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 + 0.1 * index }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
                  <Icon className="text-primary-600" size={28} />
                </div>
                
                <h3 className="text-xl font-semibold mb-2">{benefit.title}</h3>
                <p className="text-gray-600">{benefit.description}</p>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}

export default Home
