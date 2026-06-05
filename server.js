// 1. Load environment variables FIRST before any other imports
require('dotenv').config()

// 2. Import dependencies
const express = require('express')
const cookieParser = require('cookie-parser')
const { seedDatabase } = require('./config/database')
const authRoutes = require('./routes/authRoutes')
const modelRoutes = require('./routes/modelRoutes')
const globalErrorHandler = require('./middleware/globalErrorHandler')

// 3. Initialize express app
const app = express()

// 4. Global middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(express.static('public'))

// 5. Health check route
app.get('/', (req, res) => {
  res.status(200).json({
    status: "ok",
    platform: "NeuralVault API",
    version: "1.0.0",
    message: "All systems operational."
  })
})

// 6. Mount API routes
app.use('/api/auth', authRoutes)
app.use('/api/models', modelRoutes)

// 7. 404 handler for unmatched routes
app.all('*', (req, res) => {
  res.status(404).json({
    status: "fail",
    message: `Route ${req.originalUrl} not found on this server.`
  })
})

// 8. Centralized error handler (must be last)
app.use(globalErrorHandler)

// 9. Start server only after database is seeded
const PORT = process.env.PORT || 4000
seedDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ NeuralVault API is live at http://localhost:${PORT}`)
    console.log(`🌍 Environment: ${process.env.NODE_ENV}`)
    console.log(`🔐 Auth system: JWT | RBAC enabled`)
  })
})
