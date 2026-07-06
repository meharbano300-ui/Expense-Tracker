const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const morgan = require('morgan');
const { checkConnection } = require('../db');

dotenv.config();

const app = express();

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: false,
}));
app.use(morgan('dev'));

// ✅ CORS FIX (Local aur Live dono ke liye)
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1') || origin.includes('vercel.app')) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));

// ✅ Supabase connection check (doesn't crash serverless deployment if it fails)
let dbConnected = false;
checkConnection()
  .then(() => {
    dbConnected = true;
    console.log('✅ Supabase connected');
  })
  .catch((error) => {
    console.error('❌ Supabase connection error:', error.message);
    console.log('Database not connected yet, check SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.');
  });

// Routes
app.use('/api/transactions', require('../transactions'));
app.use('/api/categories', require('../categories'));
app.use('/api/goals', require('../goals'));
app.use('/api/budgets', require('../budgets'));
app.use('/api/analytics', require('../analytics'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'ExpenseTrack API is running',
    dbStatus: dbConnected ? 'Connected' : 'Disconnected',
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ✅ Port listen condition for Vercel Serverless
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running locally on port ${PORT}`);
  });
}

module.exports = app;
