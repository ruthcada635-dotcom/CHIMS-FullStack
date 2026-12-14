
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./db');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const dashboardRoutes = require('./routes/dashboard');
const resourceRoutes = require('./routes/resources');

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL ||
  'https://chims-full-stack-client.vercel.app'
)
  .split(',')
  .map(origin => origin.trim().replace(/\/$/, ''));

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header, such as server-to-server requests.
    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204
};

// CORS must run before routes and other middleware.
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

app.use(express.json({
  limit: '100kb'
}));

app.get('/', (req, res) => res.json({
  message: 'Barangay Lupi CHIMS API is running.'
}));

app.get('/api/health', async (req, res) => {
  try {
    const r = await pool.query('SELECT NOW() AS database_time');

    res.json({
      status: 'ok',
      databaseTime: r.rows[0].database_time
    });
  } catch (e) {
    res.status(500).json({
      status: 'error',
      error: 'Database connection failed.'
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', resourceRoutes);

app.use((req, res) => res.status(404).json({
  error: 'Endpoint not found.'
}));

app.use((err, req, res, next) => {
  console.error('API error:', err.message);

  const status = err.status || (
    ['23503', '23505', '23514', '23502', '22P02', '22007'].includes(err.code)
      ? 400
      : 500
  );

  res.status(status).json({
    error: status === 500
      ? 'An unexpected server error occurred. Check the server terminal.'
      : err.message
  });
});

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;

  app.listen(port, () => {
    console.log(`CHIMS API running at http://localhost:${port}`);
  });
}

module.exports = app;
