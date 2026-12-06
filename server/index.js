
const express = require('express');
const cors = require('cors');
const path = require('path');
const { testConnection, pool } = require('./postgres');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', require('./routes/auth'));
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

// Connect to Neon before starting the server
async function startServer() {
  try {
    await testConnection();

    app.listen(PORT, () => {
      console.log('==============================================');
      console.log('Digital Public Library & Book Exchange System');
      console.log(`Server running at: http://localhost:${PORT}`);
      console.log(`API available at: http://localhost:${PORT}/api/`);
      console.log('Database: Neon PostgreSQL');
      console.log('==============================================');
    });
  } catch (error) {
    console.error('Failed to connect to Neon PostgreSQL:', error);
    await pool.end();
    process.exit(1);
  }
}

startServer();
