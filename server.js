const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const morgan = require('morgan');
const { checkConnection } = require('./db');

dotenv.config();

const app = express();

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: false,
}));
app.use(morgan('dev'));

// CORS FIX
app.use(cors({
  origin: [
    'http://localhost:5174',
    'http://localhost:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:5173',
    'http://localhost:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));

// Supabase connection check (server still starts even if this fails, so you
// get a clear error message via /api/health instead of a dead connection).
let dbConnected = false;
checkConnection()
  .then(() => {
    dbConnected = true;
    console.log('✅ Supabase connected');
  })
  .catch((err) => {
    console.error('❌ Supabase connection FAILED:', err.message);
    console.error(
      '👉 Make sure you ran supabase/schema.sql on your Supabase project.\n' +
      '👉 Check SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in your .env file.'
    );
  });

// Routes
app.use('/api/transactions', require('./transactions'));
app.use('/api/categories', require('./categories'));
app.use('/api/goals', require('./goals'));
app.use('/api/budgets', require('./budgets'));
app.use('/api/analytics', require('./analytics'));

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

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 API: http://localhost:${PORT}/api`);
});

module.exports = app;
