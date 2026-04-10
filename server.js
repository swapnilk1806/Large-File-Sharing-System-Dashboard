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

// Debug route to inspect database structure
app.get('/api/debug/users', async (req, res) => {
    try {
        // Get all column information
        const columnsResult = await pool.query(`
            SELECT column_name, data_type, is_nullable, character_maximum_length, numeric_precision
            FROM information_schema.columns 
            WHERE table_name = 'users' 
            AND table_schema = 'public'
            ORDER BY ordinal_position
        `);
        
        // Get sample data
        const sampleResult = await pool.query(`
            SELECT * FROM users 
            ORDER BY id ASC 
            LIMIT 3
        `);
        
        // Search for any column that might contain storage data
        const storageColumns = columnsResult.rows.filter(col => 
            col.column_name.toLowerCase().includes('storage') ||
            col.column_name.toLowerCase().includes('space') ||
            col.column_name.toLowerCase().includes('size') ||
            col.column_name.toLowerCase().includes('used') ||
            col.column_name.toLowerCase().includes('mb') ||
            col.column_name.toLowerCase().includes('gb')
        );
        
        res.json({
            success: true,
            message: 'Database structure inspection',
            total_columns: columnsResult.rows.length,
            all_columns: columnsResult.rows,
            storage_related_columns: storageColumns,
            sample_users: sampleResult.rows,
            recommendations: {
                possible_storage_fields: storageColumns.map(col => col.column_name),
                next_steps: 'Check storage_related_columns array for actual field names containing storage data'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            message: 'Failed to inspect database structure'
        });
    }
});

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
