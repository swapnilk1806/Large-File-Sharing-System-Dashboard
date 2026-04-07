const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();
const path = require('path');

const app = express();
const port = process.env.PORT || 9000;

// Database connection
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'filedb',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '1806',
});

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Import routes
const setupDashboardRoutes = require('./routes/dashboardRoutes');
const setupUserRoutes = require('./routes/userRoutes');
const setupAuthRoutes = require('./routes/authRoutes');

// Setup routes
setupDashboardRoutes(app, pool);
setupUserRoutes(app, pool);
setupAuthRoutes(app, pool);

// Serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Test database connection
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Database connection error:', err);
    } else {
        console.log('Database connected successfully at:', res.rows[0].now);
    }
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
