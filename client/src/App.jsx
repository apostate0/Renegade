import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Write from './pages/Write'
import Detect from './pages/Detect'
import Humanize from './pages/Humanize'
import Trainer from './pages/Trainer'

function App() {
  return (
    <Routes>
      {/* Hidden admin trainer route - no navbar */}
      <Route path="/trainer" element={<Trainer />} />
      
      {/* Regular app routes with navbar */}
      <Route path="/*" element={
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
          <Navbar />
          <motion.main
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="container mx-auto px-4 py-8"
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/write" element={<Write />} />
              <Route path="/detect" element={<Detect />} />
              <Route path="/humanize" element={<Humanize />} />
            </Routes>
          </motion.main>
        </div>
      } />
    </Routes>
  )
}

export default App
