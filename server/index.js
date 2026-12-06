const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./database');

// Initialize SQLite database schema and seed data
initDatabase();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use('/api/auth', require('./routes/auth'));

// API Routes
app.use('/api/books', require('./routes/books'));
app.use('/api/borrows', require('./routes/borrows'));
app.use('/api/exchanges', require('./routes/exchanges'));
app.use('/api/donations', require('./routes/donations'));
app.use('/api/stats', require('./routes/stats'));

// Serve frontend static assets
const publicPath = path.join(__dirname, 'public');
app.use(express.static(publicPath));

// Fallback to index.html for SPA routing
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(publicPath, 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`📚 Digital Public Library & Book Exchange System`);
  console.log(`🚀 Server running at: http://localhost:${PORT}`);
  console.log(`📡 API Endpoints active at: http://localhost:${PORT}/api/`);
  console.log(`====================================================`);
});

