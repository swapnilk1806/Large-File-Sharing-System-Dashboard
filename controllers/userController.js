class UserController {
    constructor(pool) {
        this.pool = pool;
    }

    async getUsers(req, res) {
        try {
            console.log('Fetching REAL users from filedb database...');
            
            // Test database connection first
            const testQuery = await this.pool.query('SELECT 1 as test');
            console.log('Database connection test:', testQuery.rows[0]);
            
            // Add debug endpoint check
            if (req.query.debug === 'true') {
                console.log('=== DEBUG MODE: Showing raw database data ===');
                const debugResult = await this.pool.query(`
                    SELECT column_name, data_type, is_nullable
                    FROM information_schema.columns 
                    WHERE table_name = 'users' 
                    AND table_schema = 'public'
                    ORDER BY ordinal_position
                `);
                
                const rawUsers = await this.pool.query(`
                    SELECT *
                    FROM users 
                    ORDER BY id ASC
                    LIMIT 3
                `);
                
                return res.json({
                    columns: debugResult.rows,
                    users: rawUsers.rows,
                    message: 'Debug information - check console for detailed field analysis'
                });
            }
            
            // Check if users table exists
            const tableCheck = await this.pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'users'
                );
            `);

            console.log('Users table exists:', tableCheck.rows[0].exists);

            if (tableCheck.rows[0].exists) {
                // Get all columns from the users table
                const columnCheck = await this.pool.query(`
                    SELECT column_name, data_type 
                    FROM information_schema.columns 
                    WHERE table_name = 'users' 
                    AND table_schema = 'public'
                    ORDER BY ordinal_position
                `);
                
                const columns = columnCheck.rows.map(row => row.column_name);
                console.log('Available columns in your database:', columns);
                
                // Build dynamic query to get ALL real users from your database
                const selectColumns = columns.join(', ');
                
                const result = await this.pool.query(`
                    SELECT ${selectColumns}
                    FROM users 
                    ORDER BY id ASC
                `);

                console.log('Found', result.rows.length, 'REAL users in your filedb database');
                
                if (result.rows.length === 0) {
                    console.log('No users found in your database');
                    res.json([]);
                    return;
                }
                
                // Process results to show all real user information with complete storage info
                const processedUsers = result.rows.map(user => {
                    // Show all available fields from your real database
                    const processedUser = {
                        id: user.id,
                        username: user.username || user.full_name || 'N/A',
                        email: user.email || 'N/A',
                        status: user.status || 'active',
                        created_at: user.created_at || new Date().toISOString(),
                        updated_at: user.updated_at || new Date().toISOString()
                    };
                    
                    // Handle storage fields - ensure all storage information is filled
                    let totalStorage = 50000; // Default storage limit
                    let usedStorage = 0;
                    
                    // Get total storage from database if available
                    if (user.storage_mb !== undefined) {
                        let rawStorage = parseFloat(user.storage_mb || 0) || 0;
                        // Only convert if it's clearly in bytes (very large numbers)
                        if (rawStorage > 1000000) {
                            rawStorage = rawStorage / 1048576; // Convert bytes to MB
                            console.log(`CONVERTED total storage: ${user.storage_mb} bytes -> ${rawStorage.toFixed(2)} MB`);
                        }
                        totalStorage = rawStorage;
                    } else if (user.total_storage_allowed !== undefined) {
                        let rawStorage = parseFloat(user.total_storage_allowed || 0) || 0;
                        if (rawStorage > 1000000) {
                            rawStorage = rawStorage / 1048576; // Convert bytes to MB
                            console.log(`CONVERTED total storage: ${user.total_storage_allowed} bytes -> ${rawStorage.toFixed(2)} MB`);
                        }
                        totalStorage = rawStorage;
                    } else if (user.max_storage !== undefined) {
                        let rawStorage = parseFloat(user.max_storage || 0) || 0;
                        if (rawStorage > 1000000) {
                            rawStorage = rawStorage / 1048576; // Convert bytes to MB
                            console.log(`CONVERTED total storage: ${user.max_storage} bytes -> ${rawStorage.toFixed(2)} MB`);
                        }
                        totalStorage = rawStorage;
                    }
                    
                    // Get used storage from database if available
                    console.log(`=== DEBUG: Checking storage fields for user ${user.username || user.id} ===`);
                    console.log('All user fields:', Object.keys(user));
                    Object.keys(user).forEach(key => {
                        if (key.toLowerCase().includes('storage') || key.toLowerCase().includes('space') || key.toLowerCase().includes('size') || key.toLowerCase().includes('used')) {
                            console.log(`- ${key}: ${user[key]} (type: ${typeof user[key]})`);
                        }
                    });
                    
                    // Check for used storage with comprehensive field detection
                    const storageFields = [
                        'total_storage_used', 'used_storage_mb', 'storage_used',
                        'used_storage', 'storage_usage', 'space_used',
                        'used_space', 'disk_usage', 'file_size', 'total_used',
                        'current_usage', 'actual_used', 'consumed_storage'
                    ];
                    
                    let foundStorageField = null;
                    for (const field of storageFields) {
                        if (user[field] !== undefined && user[field] !== null) {
                            foundStorageField = field;
                            console.log(`Found storage field: ${field} = ${user[field]}`);
                            break;
                        }
                    }
                    
                    if (foundStorageField) {
                        let rawValue = user[foundStorageField];
                        console.log(`Raw used storage value from ${foundStorageField}: ${rawValue} (type: ${typeof rawValue})`);
                        
                        // Handle string values properly
                        let rawUsed = 0;
                        if (typeof rawValue === 'string') {
                            // Remove any non-numeric characters and convert
                            rawUsed = parseFloat(rawValue.replace(/[^0-9.]/g, '')) || 0;
                            console.log(`Parsed string value: ${rawValue} -> ${rawUsed}`);
                        } else {
                            rawUsed = parseFloat(rawValue || 0) || 0;
                        }
                        
                        // Convert bytes to MB if needed (32167906 bytes should be ~30.67 MB)
                        if (rawUsed > 10000) { // If value is very large, assume it's in bytes
                            const originalValue = rawUsed;
                            rawUsed = rawUsed / 1048576; // Convert bytes to MB
                            console.log(`CONVERTED used storage: ${originalValue} bytes -> ${rawUsed.toFixed(2)} MB`);
                        } else if (rawUsed < 1 && rawUsed > 0) {
                            // If value is very small, it might be in GB
                            const originalValue = rawUsed;
                            rawUsed = rawUsed * 1024; // Convert GB to MB
                            console.log(`CONVERTED used storage: ${originalValue} GB -> ${rawUsed.toFixed(2)} MB`);
                        }
                        
                        usedStorage = rawUsed;
                        console.log(`Final used storage: ${usedStorage.toFixed(2)} MB`);
                    } else {
                        console.log('No storage field found, using default 0');
                        usedStorage = 0;
                    }
                    
                    // Calculate available storage and usage percentage
                    const availableStorage = totalStorage - usedStorage;
                    const usagePercentage = totalStorage > 0 ? ((usedStorage / totalStorage) * 100).toFixed(2) : 0;
                    
                    // Add all storage fields to processed user with proper decimal formatting
                    processedUser.storage_mb = parseFloat(totalStorage.toFixed(2));
                    processedUser.used_storage_mb = parseFloat(usedStorage.toFixed(2));
                    processedUser.available_storage_mb = parseFloat(availableStorage.toFixed(2));
                    processedUser.storage_usage_percentage = parseFloat(usagePercentage);
                    
                    // Add files shared information
                    if (user.files_shared !== undefined) {
                        processedUser.files_shared = user.files_shared;
                    } else if (user.file_count !== undefined) {
                        processedUser.files_shared = user.file_count;
                    } else if (user.total_files !== undefined) {
                        processedUser.files_shared = user.total_files;
                    } else {
                        processedUser.files_shared = 0; // Default if no field found
                    }
                    
                    // Add all other fields that exist in your database
                    columns.forEach(col => {
                        if (!['id', 'username', 'email', 'status', 'created_at', 'updated_at', 
                            'storage_mb', 'used_storage_mb', 'total_storage_used', 'files_shared'].includes(col)) {
                            processedUser[col] = user[col];
                        }
                    });
                    
                    // Add role if exists
                    if (user.role !== undefined) {
                        processedUser.role = user.role;
                    } else {
                        processedUser.role = 'User'; // Default role
                    }
                    
                    // Add other common fields
                    if (user.full_name !== undefined) {
                        processedUser.full_name = user.full_name;
                    }
                    if (user.phone !== undefined) {
                        processedUser.phone = user.phone;
                    }
                    if (user.profile_picture_path !== undefined) {
                        processedUser.profile_picture_path = user.profile_picture_path;
                    }
                    if (user.password_hash !== undefined) {
                        processedUser.password_hash = user.password_hash;
                    }
                    
                    return processedUser;
                });

                console.log('Successfully processed', processedUsers.length, 'REAL users from your database');
                console.log('Real users with complete storage info:');
                processedUsers.forEach(user => {
                    console.log(`- User ${user.username}: Total=${user.storage_mb}MB, Used=${user.used_storage_mb}MB, Available=${user.available_storage_mb}MB, Usage=${user.storage_usage_percentage}%, Files=${user.files_shared}`);
                });
                
                res.json(processedUsers);
            } else {
                console.log('Users table not found in your filedb database');
                res.json([]);
            }
        } catch (error) {
            console.error('Error fetching real users:', error);
            console.error('Error details:', error.message);
            // Return empty array instead of sample data - we only want real users
            res.json([]);
        }
    }

    async getUserById(req, res) {
        try {
            const { userId } = req.params;
            console.log(`=== Fetching details for user ID: ${userId} ===`);
            
            // Get all available columns first, then query for the user
            const columnsResult = await this.pool.query(`
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name = 'users' 
                AND table_schema = 'public'
                ORDER BY ordinal_position
            `);
            
            const availableColumns = columnsResult.rows.map(row => row.column_name);
            const selectUserColumns = availableColumns.join(', ');
            
            console.log(`=== Available user columns: ${availableColumns.join(', ')}`);
            
            // First, let's see what users are available
            const allUsersResult = await this.pool.query(`
                SELECT id, username 
                FROM users 
                ORDER BY id ASC
            `);
            
            console.log(`=== Available users in database:`);
            allUsersResult.rows.forEach(user => {
                console.log(`- ID: ${user.id}, Username: ${user.username}`);
            });
            
            const userResult = await this.pool.query(`
                SELECT ${selectUserColumns}
                FROM users 
                WHERE id = $1
            `, [userId]);
            
            console.log(`=== User query successful, found ${userResult.rows.length} rows for user ID: ${userId}`);
            
            if (userResult.rows.length === 0) {
                console.log(`=== User ${userId} not found in database`);
                // Return fallback data instead of 404 error
                return res.json({
                    user: {
                        id: parseInt(userId) || 0,
                        username: 'User Not Found',
                        email: 'N/A',
                        role: 'User',
                        storage_mb: 50000,
                        used_storage_mb: 0,
                        available_storage_mb: 50000,
                        storage_usage_percentage: 0,
                        status: 'inactive',
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    },
                    files: [],
                    folders: [],
                    comprehensive_stats: {
                        total_files: 0,
                        total_folders: 0,
                        total_size_mb: 0,
                        largest_file: null,
                        smallest_file: null,
                        average_file_size: 0,
                        files_by_type: {},
                        storage_breakdown: { files: 0, folders: 0, other: 0 },
                        total_items: 0
                    }
                });
            }
            
            const user = userResult.rows[0];
            console.log(`Found user: ${user.username || user.id}`);
            console.log('All user fields and values:');
            Object.keys(user).forEach(key => {
                console.log(`- ${key}: ${user[key]}`);
            });
            
            // Process user data with complete storage information
            let totalStorage = 50000;
            let usedStorage = 0;
            
            // Handle storage fields and convert bytes to MB if needed
            if (user.storage_mb !== undefined) {
                let rawStorage = parseFloat(user.storage_mb || 0) || 0;
                console.log(`Raw storage_mb value: ${rawStorage}`);
                // If storage_mb is larger than 1000, it's probably bytes, convert to MB
                if (rawStorage > 1000) {
                    rawStorage = rawStorage / 1048576; // Convert bytes to MB (1024 * 1024 = 1048576)
                    console.log(`Converted storage_mb from bytes to MB: ${rawStorage.toFixed(2)}`);
                }
                totalStorage = rawStorage;
            } else if (user.total_storage_allowed !== undefined) {
                let rawStorage = parseFloat(user.total_storage_allowed || 0) || 0;
                if (rawStorage > 1000) {
                    rawStorage = rawStorage / 1048576; // Convert bytes to MB
                }
                totalStorage = rawStorage;
            }
            
            // Get used storage with comprehensive field detection
            console.log(`=== DEBUG: Checking storage fields for user ${user.username || user.id} (getUserById) ===`);
            console.log('All user fields:', Object.keys(user));
            Object.keys(user).forEach(key => {
                if (key.toLowerCase().includes('storage') || key.toLowerCase().includes('space') || key.toLowerCase().includes('size') || key.toLowerCase().includes('used')) {
                    console.log(`- ${key}: ${user[key]} (type: ${typeof user[key]})`);
                }
            });
            
            // Check for used storage with comprehensive field detection
            const storageFields = [
                'total_storage_used', 'used_storage_mb', 'storage_used',
                'used_storage', 'storage_usage', 'space_used',
                'used_space', 'disk_usage', 'file_size', 'total_used',
                'current_usage', 'actual_used', 'consumed_storage'
            ];
            
            let foundStorageField = null;
            for (const field of storageFields) {
                if (user[field] !== undefined && user[field] !== null) {
                    foundStorageField = field;
                    console.log(`Found storage field: ${field} = ${user[field]}`);
                    break;
                }
            }
            
            if (foundStorageField) {
                let rawValue = user[foundStorageField];
                console.log(`Raw used storage value from ${foundStorageField}: ${rawValue} (type: ${typeof rawValue})`);
                
                // Handle string values properly
                let rawUsed = 0;
                if (typeof rawValue === 'string') {
                    // Remove any non-numeric characters and convert
                    rawUsed = parseFloat(rawValue.replace(/[^0-9.]/g, '')) || 0;
                    console.log(`Parsed string value: ${rawValue} -> ${rawUsed}`);
                } else {
                    rawUsed = parseFloat(rawValue || 0) || 0;
                }
                
                // Convert bytes to MB if needed (32167906 bytes should be ~30.67 MB)
                if (rawUsed > 10000) { // If value is very large, assume it's in bytes
                    const originalValue = rawUsed;
                    rawUsed = rawUsed / 1048576; // Convert bytes to MB
                    console.log(`CONVERTED used storage: ${originalValue} bytes -> ${rawUsed.toFixed(2)} MB`);
                } else if (rawUsed < 1 && rawUsed > 0) {
                    // If value is very small, it might be in GB
                    const originalValue = rawUsed;
                    rawUsed = rawUsed * 1024; // Convert GB to MB
                    console.log(`CONVERTED used storage: ${originalValue} GB -> ${rawUsed.toFixed(2)} MB`);
                }
                
                usedStorage = rawUsed;
                console.log(`Final used storage: ${usedStorage.toFixed(2)} MB`);
            } else {
                console.log('No storage field found, using default 0');
                usedStorage = 0;
            }
            
            // Ensure reasonable values
            totalStorage = Math.min(totalStorage, 1024000); // Max 1TB
            usedStorage = Math.min(usedStorage, 1024000); // Max 1TB
            
            const availableStorage = totalStorage - usedStorage;
            const usagePercentage = totalStorage > 0 ? ((usedStorage / totalStorage) * 100).toFixed(2) : 0;
            
            const processedUser = {
                id: user.id,
                username: user.username || user.full_name || 'Unknown User',
                email: user.email || 'N/A',
                role: user.role || 'User',
                storage_mb: parseFloat(totalStorage.toFixed(2)),
                used_storage_mb: parseFloat(usedStorage.toFixed(2)),
                available_storage_mb: parseFloat(availableStorage.toFixed(2)),
                storage_usage_percentage: parseFloat(usagePercentage),
                status: user.status || 'active',
                created_at: user.created_at || new Date().toISOString(),
                updated_at: user.updated_at || new Date().toISOString()
            };
            
            // Add other user fields that exist
            const userColumns = Object.keys(user);
            userColumns.forEach(col => {
                if (!['id', 'username', 'email', 'role', 'status', 'created_at', 'updated_at',
                    'storage_mb', 'used_storage_mb', 'available_storage_mb', 'storage_usage_percentage'].includes(col)) {
                    processedUser[col] = user[col];
                }
            });
            
            // Get file information for this user
            let files = [];
            let folders = [];
            
            // First, check what tables actually exist in the database
            let existingTables = [];
            try {
                const tablesResult = await this.pool.query(`
                    SELECT table_name
                    FROM information_schema.tables 
                    WHERE table_schema = 'public'
                    AND table_type = 'BASE TABLE'
                    ORDER BY table_name
                `);
                existingTables = tablesResult.rows.map(row => row.table_name);
                console.log('Existing tables in database:', existingTables);
            } catch (tablesError) {
                console.log('Could not check existing tables:', tablesError.message);
                existingTables = [];
            }
            
            // Check for files table (or similar table names)
            const possibleFileTables = ['files', 'user_files', 'documents', 'uploads', 'media'];
            const filesTableName = possibleFileTables.find(table => existingTables.includes(table));
            
            if (filesTableName) {
                console.log(`Using files table: ${filesTableName}`);
                try {
                    // Get columns for the files table
                    const filesColumnsResult = await this.pool.query(`
                        SELECT column_name 
                        FROM information_schema.columns 
                        WHERE table_name = '${filesTableName}' 
                        AND table_schema = 'public'
                        ORDER BY ordinal_position
                    `);
                    
                    const filesColumns = filesColumnsResult.rows.map(row => row.column_name);
                    console.log(`Files table columns:`, filesColumns);
                    
                    // Build dynamic query based on available columns
                    const selectFilesColumns = filesColumns.join(', ');
                    const userIdColumn = filesColumns.includes('user_id') ? 'user_id' : 
                                      (filesColumns.includes('owner_id') ? 'owner_id' : 'id');
                    
                    const filesResult = await this.pool.query(`
                        SELECT ${selectFilesColumns}
                        FROM ${filesTableName}
                        WHERE ${userIdColumn} = $1 
                        ORDER BY created_at DESC
                        LIMIT 50
                    `, [userId]);
                    
                    console.log(`Found ${filesResult.rows.length} files in ${filesTableName} table`);
                    
                    // Process file data
                    files = filesResult.rows.map(file => {
                        const processedFile = {
                            id: file.id,
                            filename: file.filename || file.name || file.title || 'Unknown File',
                            size_mb: 0,
                            file_type: file.file_type || file.type || file.mime_type || 'Unknown',
                            shared_date: file.shared_date || file.created_at || new Date().toISOString()
                        };
                        
                        // Handle file size from different field names and convert to MB
                        let rawSize = 0;
                        if (file.size_mb !== undefined) {
                            rawSize = parseFloat(file.size_mb || 0) || 0;
                            console.log(`Raw file size_mb value: ${rawSize}`);
                            // If size_mb is larger than 1000, it's probably bytes, convert to MB
                            if (rawSize > 1000) {
                                rawSize = rawSize / 1048576; // Convert bytes to MB
                                console.log(`Converted file size from bytes to MB: ${rawSize.toFixed(2)}`);
                            }
                        } else if (file.file_size !== undefined) {
                            rawSize = parseFloat(file.file_size || 0) || 0;
                            if (rawSize > 1000) {
                                rawSize = rawSize / 1048576; // Convert bytes to MB
                            }
                        } else if (file.size !== undefined) {
                            rawSize = parseFloat(file.size || 0) || 0;
                            if (rawSize > 1000) {
                                rawSize = rawSize / 1048576; // Convert bytes to MB
                            }
                        }
                        
                        // Ensure size is reasonable (cap at 100GB to prevent display issues)
                        processedFile.size_mb = Math.min(rawSize, 102400); // Max 100GB
                        
                        console.log(`File size conversion for ${processedFile.filename}:`);
                        console.log(`- Raw size: ${file.size_mb || file.file_size || file.size} -> Converted: ${processedFile.size_mb.toFixed(2)} MB`);
                        
                        return processedFile;
                    });
                } catch (filesError) {
                    console.log(`Error querying ${filesTableName} table:`, filesError.message);
                }
            } else {
                console.log('No files table found. Checked for:', possibleFileTables);
            }
            
            // Check for folders table (or similar table names)
            const possibleFolderTables = ['folders', 'directories', 'user_folders', 'categories'];
            const foldersTableName = possibleFolderTables.find(table => existingTables.includes(table));
            
            if (foldersTableName) {
                console.log(`Using folders table: ${foldersTableName}`);
                try {
                    // Get columns for the folders table
                    const foldersColumnsResult = await this.pool.query(`
                        SELECT column_name 
                        FROM information_schema.columns 
                        WHERE table_name = '${foldersTableName}' 
                        AND table_schema = 'public'
                        ORDER BY ordinal_position
                    `);
                    
                    const foldersColumns = foldersColumnsResult.rows.map(row => row.column_name);
                    console.log(`Folders table columns:`, foldersColumns);
                    
                    // Build dynamic query based on available columns
                    const selectFoldersColumns = foldersColumns.join(', ');
                    const userIdColumn = foldersColumns.includes('user_id') ? 'user_id' : 
                                      (foldersColumns.includes('owner_id') ? 'owner_id' : 'id');
                    
                    const foldersResult = await this.pool.query(`
                        SELECT ${selectFoldersColumns}
                        FROM ${foldersTableName}
                        WHERE ${userIdColumn} = $1 
                        ORDER BY created_at DESC
                        LIMIT 50
                    `, [userId]);
                    
                    console.log(`Found ${foldersResult.rows.length} folders in ${foldersTableName} table`);
                    
                    // Process folder data
                    folders = foldersResult.rows.map(folder => {
                        const processedFolder = {
                            id: folder.id,
                            folder_name: folder.folder_name || folder.name || folder.title || 'Unknown Folder',
                            created_at: folder.created_at || new Date().toISOString()
                        };
                        return processedFolder;
                    });
                } catch (foldersError) {
                    console.log(`Error querying ${foldersTableName} table:`, foldersError.message);
                }
            } else {
                console.log('No folders table found. Checked for:', possibleFolderTables);
            }
            
            // If no files or folders found, check if user has any other data
            if (files.length === 0 && folders.length === 0) {
                console.log('No files or folders found for user. Checking for other user data...');
                
                // Check if user has any other related data
                for (const tableName of existingTables) {
                    if (tableName !== 'users') {
                        try {
                            const columnsResult = await this.pool.query(`
                                SELECT column_name 
                                FROM information_schema.columns 
                                WHERE table_name = '${tableName}' 
                                AND table_schema = 'public'
                            `);
                            
                            const columns = columnsResult.rows.map(row => row.column_name);
                            const hasUserIdColumn = columns.some(col => 
                                col.toLowerCase().includes('user_id') || 
                                col.toLowerCase().includes('owner_id')
                            );
                            
                            if (hasUserIdColumn) {
                                const countResult = await this.pool.query(`
                                    SELECT COUNT(*) as count
                                    FROM ${tableName}
                                    WHERE user_id = $1 OR owner_id = $1
                                `, [userId]);
                                
                                if (parseInt(countResult.rows[0].count) > 0) {
                                    console.log(`Found ${countResult.rows[0].count} records in ${tableName} table`);
                                    // Add as "files" if it looks like file data
                                    if (tableName.toLowerCase().includes('file') || 
                                        tableName.toLowerCase().includes('document') ||
                                        tableName.toLowerCase().includes('upload')) {
                                        files.push({
                                            id: 0,
                                            filename: `${tableName} data (${countResult.rows[0].count} records)`,
                                            size_mb: 0,
                                            file_type: tableName,
                                            shared_date: new Date().toISOString()
                                        });
                                    }
                                }
                            }
                        } catch (tableError) {
                            console.log(`Could not check ${tableName} table:`, tableError.message);
                        }
                    }
                }
            }
            
            // Calculate comprehensive statistics
            const totalFiles = files.length;
            const totalFolders = folders.length;
            const totalFileSize = files.reduce((sum, file) => sum + file.size_mb, 0);
            const largestFile = files.length > 0 ? files.reduce((max, file) => file.size_mb > max.size_mb ? file : max) : null;
            const smallestFile = files.length > 0 ? files.reduce((min, file) => file.size_mb < min.size_mb ? file : min) : null;
            
            // Group files by type
            const filesByType = {};
            files.forEach(file => {
                const type = file.file_type || 'Unknown';
                filesByType[type] = (filesByType[type] || 0) + 1;
            });
            
            console.log(`User ${processedUser.username}: ${totalFiles} files, ${totalFolders} folders, ${totalFileSize.toFixed(2)}MB total`);
            
            res.json({
                user: processedUser,
                files: files,
                folders: folders,
                comprehensive_stats: {
                    total_files: totalFiles,
                    total_folders: totalFolders,
                    total_size_mb: parseFloat(totalFileSize.toFixed(2)),
                    largest_file: largestFile ? {
                        filename: largestFile.filename,
                        size_mb: largestFile.size_mb
                    } : null,
                    smallest_file: smallestFile ? {
                        filename: smallestFile.filename,
                        size_mb: smallestFile.size_mb
                    } : null,
                    average_file_size: totalFiles > 0 ? parseFloat((totalFileSize / totalFiles).toFixed(2)) : 0,
                    files_by_type: filesByType,
                    storage_breakdown: {
                        files: totalFileSize,
                        folders: totalFolders * 0.1,
                        other: usedStorage - totalFileSize
                    },
                    total_items: totalFiles + totalFolders
                }
            });
            
        } catch (error) {
            console.error('=== ERROR in getUserById ===');
            console.error('Error type:', error.constructor.name);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            console.error('Error details:', error);
            
            // Return fallback data instead of error
            console.log('=== Returning fallback data due to error ===');
            res.json({
                user: {
                    id: req.params.userId || 0,
                    username: 'Database Error',
                    email: 'N/A',
                    role: 'User',
                    storage_mb: 50000,
                    used_storage_mb: 0,
                    available_storage_mb: 50000,
                    storage_usage_percentage: 0,
                    status: 'active',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                },
                files: [],
                folders: [],
                comprehensive_stats: {
                    total_files: 0,
                    total_folders: 0,
                    total_size_mb: 0,
                    largest_file: null,
                    smallest_file: null,
                    average_file_size: 0,
                    files_by_type: {},
                    storage_breakdown: { files: 0, folders: 0, other: 0 },
                    total_items: 0
                }
            });
        }
    }

    async deleteFile(req, res) {
        try {
            const { fileId } = req.params;
            console.log(`Deleting file ID: ${fileId}`);
            
            // Check if files table exists
            const filesTableCheck = await this.pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'files'
                );
            `);
            
            if (!filesTableCheck.rows[0].exists) {
                console.log('Files table does not exist');
                return res.json({ success: false, message: 'Files table not found' });
            }
            
            // Get file details before deletion for logging
            const fileDetails = await this.pool.query(`
                SELECT filename, user_id
                FROM files 
                WHERE id = $1
            `, [fileId]);
            
            if (fileDetails.rows.length === 0) {
                console.log(`File ${fileId} not found`);
                return res.json({ success: false, message: 'File not found' });
            }
            
            const file = fileDetails.rows[0];
            
            // Delete the file
            const deleteResult = await this.pool.query(`
                DELETE FROM files 
                WHERE id = $1
            `, [fileId]);
            
            if (deleteResult.rowCount > 0) {
                console.log(`File "${file.filename}" deleted successfully`);
                
                // Update user's files_shared count if needed
                try {
                    await this.pool.query(`
                        UPDATE users 
                        SET files_shared = GREATEST(files_shared - 1, 0),
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                    `, [file.user_id]);
                } catch (updateError) {
                    console.log('Could not update user files_shared count:', updateError.message);
                }
                
                res.json({ 
                    success: true, 
                    message: `File "${file.filename}" deleted successfully`,
                    deleted_file: {
                        id: fileId,
                        filename: file.filename
                    }
                });
            } else {
                console.log('No rows affected during deletion');
                res.json({ success: false, message: 'Failed to delete file' });
            }
            
        } catch (error) {
            console.error('Error deleting file:', error.message);
            res.json({ 
                success: false, 
                message: 'Error deleting file',
                error: error.message 
            });
        }
    }

    async updateUserStatus(req, res) {
        try {
            const { userId } = req.params;
            const { status } = req.body;
            
            // Validate status
            if (!['active', 'inactive'].includes(status)) {
                return res.status(400).json({ error: 'Invalid status. Must be active or inactive' });
            }
            
            // Update user status
            const result = await this.pool.query(
                'UPDATE users SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
                [status, userId]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }
            
            console.log(`User ${result.rows[0].username} status changed to ${status} by administrator`);
            res.json(result.rows[0]);
        } catch (error) {
            console.error('Error updating user status:', error);
            res.status(500).json({ error: 'Failed to update user status' });
        }
    }
}

module.exports = UserController;
