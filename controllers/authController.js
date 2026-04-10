class AuthController {
    constructor(pool) {
        this.pool = pool;
    }

    async register(req, res) {
        try {
            const { username, email, password } = req.body;
            
            console.log('=== Registration Attempt ===');
            console.log('Username:', username);
            console.log('Email:', email);
            console.log('Password length:', password ? password.length : 0);
            
            // Validate input
            if (!username || !email || !password) {
                console.log('=== Validation Failed: Missing fields ===');
                return res.status(400).json({ error: 'All fields are required' });
            }
            
            if (password.length < 6) {
                console.log('=== Validation Failed: Password too short ===');
                return res.status(400).json({ error: 'Password must be at least 6 characters long' });
            }
            
            // Check if users table exists, create if not
            console.log('=== Checking users table ===');
            const tableCheck = await this.pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'users'
                );
            `);
            
            console.log('Users table exists:', tableCheck.rows[0].exists);
            
            if (!tableCheck.rows[0].exists) {
                console.log('=== Creating users table ===');
                await this.pool.query(`
                    CREATE TABLE users (
                        id SERIAL PRIMARY KEY,
                        username VARCHAR(50) UNIQUE NOT NULL,
                        email VARCHAR(100) UNIQUE NOT NULL,
                        password_hash VARCHAR(255) NOT NULL,
                        role VARCHAR(20) DEFAULT 'User',
                        storage_mb INTEGER DEFAULT 50000,
                        used_storage_mb INTEGER DEFAULT 0,
                        files_shared INTEGER DEFAULT 0,
                        status VARCHAR(20) DEFAULT 'active',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                `);
                console.log('=== Users table created successfully ===');
            } else {
                // Check existing columns and add missing ones
                console.log('=== Checking existing columns ===');
                const columnsResult = await this.pool.query(`
                    SELECT column_name 
                    FROM information_schema.columns 
                    WHERE table_name = 'users' 
                    AND table_schema = 'public'
                    ORDER BY ordinal_position
                `);
                
                const existingColumns = columnsResult.rows.map(row => row.column_name);
                console.log('Existing columns:', existingColumns);
                
                // Add missing columns if needed
                const requiredColumns = ['username', 'email', 'password_hash', 'role', 'storage_mb', 'used_storage_mb', 'files_shared', 'status', 'created_at', 'updated_at'];
                
                for (const column of requiredColumns) {
                    if (!existingColumns.includes(column)) {
                        console.log(`=== Adding missing column: ${column} ===`);
                        let columnDefinition = '';
                        
                        switch (column) {
                            case 'role':
                                columnDefinition = 'VARCHAR(20) DEFAULT \'User\'';
                                break;
                            case 'storage_mb':
                                columnDefinition = 'INTEGER DEFAULT 50000';
                                break;
                            case 'used_storage_mb':
                                columnDefinition = 'INTEGER DEFAULT 0';
                                break;
                            case 'files_shared':
                                columnDefinition = 'INTEGER DEFAULT 0';
                                break;
                            case 'status':
                                columnDefinition = 'VARCHAR(20) DEFAULT \'active\'';
                                break;
                            case 'created_at':
                                columnDefinition = 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP';
                                break;
                            case 'updated_at':
                                columnDefinition = 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP';
                                break;
                            default:
                                continue; // Skip columns that should already exist
                        }
                        
                        await this.pool.query(`
                            ALTER TABLE users ADD COLUMN ${column} ${columnDefinition}
                        `);
                        console.log(`=== Added column: ${column} ===`);
                    }
                }
            }
            
            // Check if user already exists
            console.log('=== Checking for existing user ===');
            const existingUser = await this.pool.query(
                'SELECT id, username, email FROM users WHERE email = $1 OR username = $2',
                [email, username]
            );
            
            console.log('Existing users found:', existingUser.rows.length);
            
            if (existingUser.rows.length > 0) {
                console.log('=== User already exists ===');
                const existing = existingUser.rows[0];
                if (existing.email === email) {
                    return res.status(400).json({ error: 'Email already registered' });
                } else {
                    return res.status(400).json({ error: 'Username already taken' });
                }
            }
            
            // Hash password
            console.log('=== Hashing password ===');
            const bcrypt = require('bcrypt');
            const hashedPassword = await bcrypt.hash(password, 10);
            console.log('Password hashed successfully');
            
            // Insert new user
            console.log('=== Inserting new user ===');
            
            // Get current columns to build dynamic INSERT
            const currentColumnsResult = await this.pool.query(`
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name = 'users' 
                AND table_schema = 'public'
                ORDER BY ordinal_position
            `);
            
            const availableColumns = currentColumnsResult.rows.map(row => row.column_name);
            console.log('Available columns for INSERT:', availableColumns);
            
            // Build dynamic INSERT query
            const insertColumns = ['username', 'email', 'password_hash'];
            const insertValues = [username, email, hashedPassword];
            const insertPlaceholders = ['$1', '$2', '$3'];
            let paramIndex = 4;
            
            // Add optional columns if they exist
            if (availableColumns.includes('full_name')) {
                insertColumns.push('full_name');
                insertValues.push(username); // Use username as full_name if not provided
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('role')) {
                insertColumns.push('role');
                insertValues.push('User');
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('storage_mb')) {
                insertColumns.push('storage_mb');
                insertValues.push(50000);
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('used_storage_mb')) {
                insertColumns.push('used_storage_mb');
                insertValues.push(0);
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('files_shared')) {
                insertColumns.push('files_shared');
                insertValues.push(0);
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('status')) {
                insertColumns.push('status');
                insertValues.push('active');
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('created_at')) {
                insertColumns.push('created_at');
                insertValues.push(new Date());
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            if (availableColumns.includes('updated_at')) {
                insertColumns.push('updated_at');
                insertValues.push(new Date());
                insertPlaceholders.push(`$${paramIndex++}`);
            }
            
            const insertQuery = `
                INSERT INTO users (${insertColumns.join(', ')})
                VALUES (${insertPlaceholders.join(', ')})
                RETURNING id, username, email
            `;
            
            console.log('INSERT Query:', insertQuery);
            console.log('INSERT Values:', insertValues);
            
            const result = await this.pool.query(insertQuery, insertValues);
            
            console.log('=== User registered successfully ===');
            console.log('New user ID:', result.rows[0].id);
            
            res.status(201).json({
                message: 'User registered successfully',
                user: {
                    id: result.rows[0].id,
                    username: result.rows[0].username,
                    email: result.rows[0].email,
                    role: result.rows[0].role
                }
            });
            
        } catch (error) {
            console.error('=== Registration Error ===');
            console.error('Error type:', error.constructor.name);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            
            // Check for specific database errors
            if (error.code === '23505') {
                // Unique violation
                if (error.message.includes('users_email_key')) {
                    return res.status(400).json({ error: 'Email already registered' });
                } else if (error.message.includes('users_username_key')) {
                    return res.status(400).json({ error: 'Username already taken' });
                }
            } else if (error.code === 'ECONNREFUSED') {
                return res.status(500).json({ error: 'Database connection failed. Please check database server.' });
            } else if (error.code === '3D000') {
                return res.status(500).json({ error: 'Database does not exist. Please create the database first.' });
            }
            
            res.status(500).json({ 
                error: 'Registration failed',
                details: error.message 
            });
        }
    }

    async login(req, res) {
        try {
            const { email, password } = req.body;
            
            console.log('Login attempt:', { email });
            
            if (!email || !password) {
                return res.status(400).json({ error: 'Email and password are required' });
            }
            
            // Find user by email
            const result = await this.pool.query(
                'SELECT * FROM users WHERE email = $1',
                [email]
            );
            
            if (result.rows.length === 0) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }
            
            const user = result.rows[0];
            
            // Check if user is active
            if (user.status && user.status.toLowerCase() !== 'active') {
                console.log(`Login blocked: User ${user.username} is ${user.status}`);
                return res.status(403).json({ 
                    error: 'Account is inactive. Please contact administrator.',
                    status: user.status 
                });
            }
            
            // Compare password
            const bcrypt = require('bcrypt');
            const passwordMatch = await bcrypt.compare(password, user.password_hash);
            
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }
            
            // Update last login time
            await this.pool.query(
                'UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
                [user.id]
            );
            
            console.log('User logged in successfully:', user.username);
            
            // Generate JWT token (simple token for demo)
            const token = Buffer.from(`${user.id}:${user.username}:${Date.now()}`).toString('base64');
            
            res.json({
                message: 'Login successful',
                token: token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                    status: user.status
                }
            });
            
        } catch (error) {
            console.error('Login error:', error.message);
            res.status(500).json({ error: 'Login failed' });
        }
    }

    async changePassword(req, res) {
        try {
            const { currentPassword, newPassword } = req.body;
            
            console.log('Password change attempt');
            
            if (!currentPassword || !newPassword) {
                return res.status(400).json({ error: 'Current password and new password are required' });
            }
            
            if (newPassword.length < 6) {
                return res.status(400).json({ error: 'New password must be at least 6 characters long' });
            }
            
            // Get user from token (simplified - in production, use proper JWT verification)
            const user = req.user; // This would come from middleware
            
            if (!user || !user.id) {
                return res.status(401).json({ error: 'User not authenticated' });
            }
            
            // Get current user data
            const result = await this.pool.query(
                'SELECT password_hash FROM users WHERE id = $1',
                [user.id]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }
            
            // Verify current password
            const bcrypt = require('bcrypt');
            const passwordMatch = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
            
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }
            
            // Hash new password
            const hashedNewPassword = await bcrypt.hash(newPassword, 10);
            
            // Update password
            await this.pool.query(
                'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [hashedNewPassword, user.id]
            );
            
            console.log('Password changed successfully for user:', user.username);
            
            res.json({
                message: 'Password changed successfully'
            });
            
        } catch (error) {
            console.error('Password change error:', error.message);
            res.status(500).json({ error: 'Failed to change password' });
        }
    }
}

module.exports = AuthController;
