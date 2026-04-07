class UserModel {
    constructor(pool) {
        this.pool = pool;
    }

    async getAllUsers() {
        try {
            const result = await this.pool.query(`
                SELECT 
                    id, 
                    username, 
                    email, 
                    role, 
                    storage_mb, 
                    used_storage_mb, 
                    files_shared,
                    status,
                    created_at,
                    updated_at
                FROM users 
                ORDER BY username
            `);
            
            return result.rows;
        } catch (error) {
            console.error('Error getting all users:', error);
            return [];
        }
    }

    async getUserById(userId) {
        try {
            const result = await this.pool.query(`
                SELECT 
                    id, 
                    username, 
                    email, 
                    role, 
                    storage_mb, 
                    used_storage_mb, 
                    files_shared,
                    status,
                    created_at,
                    updated_at
                FROM users 
                WHERE id = $1
            `, [userId]);
            
            return result.rows[0] || null;
        } catch (error) {
            console.error('Error getting user by ID:', error);
            return null;
        }
    }

    async getUserFiles(userId) {
        try {
            const result = await this.pool.query(`
                SELECT 
                    id,
                    filename, 
                    size_mb, 
                    file_type, 
                    shared_date
                FROM files 
                WHERE user_id = $1 
                ORDER BY shared_date DESC
            `, [userId]);
            
            return result.rows;
        } catch (error) {
            console.error('Error getting user files:', error);
            return [];
        }
    }

    async updateUserStatus(userId, status) {
        try {
            const result = await this.pool.query(
                'UPDATE users SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
                [status, userId]
            );
            
            return result.rows[0] || null;
        } catch (error) {
            console.error('Error updating user status:', error);
            return null;
        }
    }

    async checkStorageLimits() {
        try {
            const result = await this.pool.query(`
                SELECT id, username, used_storage_mb, storage_mb, status
                FROM users 
                WHERE used_storage_mb > storage_mb AND status = 'active'
            `);
            
            return result.rows;
        } catch (error) {
            console.error('Error checking storage limits:', error);
            return [];
        }
    }

    async createUsersTable() {
        try {
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    username VARCHAR(50) UNIQUE NOT NULL,
                    email VARCHAR(100) UNIQUE,
                    role VARCHAR(20) DEFAULT 'User',
                    storage_mb INTEGER DEFAULT 50000,
                    used_storage_mb INTEGER DEFAULT 0,
                    files_shared INTEGER DEFAULT 0,
                    status VARCHAR(20) DEFAULT 'active',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            
            return true;
        } catch (error) {
            console.error('Error creating users table:', error);
            return false;
        }
    }

    async createFilesTable() {
        try {
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS files (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER REFERENCES users(id),
                    filename VARCHAR(255) NOT NULL,
                    size_mb DECIMAL(10,2),
                    file_type VARCHAR(50),
                    shared_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            
            return true;
        } catch (error) {
            console.error('Error creating files table:', error);
            return false;
        }
    }

    async insertSampleUsers() {
        try {
            await this.pool.query(`
                INSERT INTO users (username, email, role, storage_mb, used_storage_mb, files_shared, status) VALUES
                ('admin', 'admin@example.com', 'Administrator', 50000, 25000, 15, 'active'),
                ('john_doe', 'john@example.com', 'User', 50000, 48000, 8, 'active'),
                ('jane_smith', 'jane@example.com', 'User', 50000, 35000, 12, 'active'),
                ('bob_wilson', 'bob@example.com', 'User', 50000, 51000, 5, 'inactive'),
                ('alice_brown', 'alice@example.com', 'Premium', 50000, 42000, 25, 'active'),
                ('charlie_davis', 'charlie@example.com', 'User', 50000, 12000, 3, 'active')
                ON CONFLICT (username) DO NOTHING
            `);
            
            return true;
        } catch (error) {
            console.error('Error inserting sample users:', error);
            return false;
        }
    }

    async insertSampleFiles() {
        try {
            await this.pool.query(`
                INSERT INTO files (user_id, filename, size_mb, file_type, shared_date) VALUES
                (1, 'project_report.pdf', 25.5, 'PDF', '2024-01-15'),
                (1, 'presentation.pptx', 45.2, 'PowerPoint', '2024-01-20'),
                (2, 'photo_album.zip', 125.8, 'Archive', '2024-02-01'),
                (3, 'video_tutorial.mp4', 850.3, 'Video', '2024-02-10'),
                (4, 'document.docx', 12.1, 'Word', '2024-02-15'),
                (5, 'database_backup.sql', 450.7, 'SQL', '2024-03-01'),
                (6, 'image_gallery.jpg', 8.9, 'Image', '2024-03-05')
                ON CONFLICT DO NOTHING
            `);
            
            return true;
        } catch (error) {
            console.error('Error inserting sample files:', error);
            return false;
        }
    }
}

module.exports = UserModel;
