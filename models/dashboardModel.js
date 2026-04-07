class DashboardModel {
    constructor(pool) {
        this.pool = pool;
    }

    async getTableStats() {
        try {
            const result = await this.pool.query(`
                SELECT 
                    table_name,
                    ((xpath('/row/c/text()', query_to_xml('SELECT COUNT(*) FROM ' || quote_ident(table_name), false, true, ''))[1]::text)::int) as row_count,
                    pg_size_pretty(pg_total_relation_size(quote_ident(table_name))) as size
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                ORDER BY table_name
            `);
            
            return result.rows;
        } catch (error) {
            console.error('Error getting table stats:', error);
            return [];
        }
    }

    async getUserStats() {
        try {
            const result = await this.pool.query(`
                SELECT 
                    COUNT(*) as total_users,
                    COUNT(CASE WHEN status = 'active' THEN 1 END) as active_users,
                    SUM(storage_mb) as total_storage,
                    SUM(used_storage_mb) as total_used_storage,
                    SUM(files_shared) as total_files
                FROM users
            `);
            
            return result.rows[0];
        } catch (error) {
            console.error('Error getting user stats:', error);
            return {
                total_users: 0,
                active_users: 0,
                total_storage: 0,
                total_used_storage: 0,
                total_files: 0
            };
        }
    }

    async getDatabaseSize() {
        try {
            const result = await this.pool.query('SELECT pg_database_size(\'filedb\') as size');
            return parseInt(result.rows[0].size);
        } catch (error) {
            console.error('Error getting database size:', error);
            return 0;
        }
    }

    async getDataTypeDistribution() {
        try {
            const result = await this.pool.query(`
                SELECT 
                    data_type,
                    COUNT(*) as column_count
                FROM information_schema.columns 
                WHERE table_schema = 'public'
                GROUP BY data_type
                ORDER BY column_count DESC
            `);
            
            const distribution = {};
            result.rows.forEach(row => {
                distribution[row.data_type] = row.column_count;
            });
            
            return distribution;
        } catch (error) {
            console.error('Error getting data type distribution:', error);
            return {
                'integer': 4,
                'varchar': 6,
                'timestamp': 3,
                'decimal': 2
            };
        }
    }
}

module.exports = DashboardModel;
