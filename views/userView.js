class UserView {
    renderUsers(users) {
        console.log('renderUsers called with:', users);
        const tbody = document.getElementById('users-tbody');
        console.log('users-tbody element:', tbody);
        
        if (!tbody) {
            console.error('users-tbody element not found');
            return;
        }
        
        tbody.innerHTML = '';
        
        if (!users || users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="11" style="text-align: center; padding: 20px;">No users available</td></tr>';
            console.log('No users to render');
            return;
        }
        
        console.log('Rendering', users.length, 'users');
        users.forEach(user => {
            const row = document.createElement('tr');
            const availableStorage = (user.storage_mb || 0) - (user.used_storage_mb || 0);
            const createdDate = user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A';
            const usagePercentage = user.storage_mb > 0 ? ((user.used_storage_mb || 0) / user.storage_mb * 100).toFixed(1) : 0;
            const isOverLimit = (user.used_storage_mb || 0) > (user.storage_mb || 0);
            const status = user.status || 'active';
            
            // Format storage sizes for better display
            const formatStorageSize = (sizeInMB) => {
                if (sizeInMB >= 1024) {
                    return `${(sizeInMB / 1024).toFixed(2)} GB`;
                }
                return `${sizeInMB.toFixed(2)} MB`;
            };
            
            // Determine storage status color and text
            let storageStatus = 'Normal';
            let storageClass = 'storage-normal';
            if (isOverLimit) {
                storageStatus = 'Over Limit';
                storageClass = 'storage-over-limit';
            } else if (usagePercentage >= 90) {
                storageStatus = 'Critical';
                storageClass = 'storage-critical';
            } else if (usagePercentage >= 75) {
                storageStatus = 'Warning';
                storageClass = 'storage-warning';
            } else if (usagePercentage >= 50) {
                storageStatus = 'Moderate';
                storageClass = 'storage-moderate';
            }
            
            // Add admin-user-row class for admin users
            const isAdmin = user.role === 'Administrator';
            const rowClass = isAdmin ? 'admin-user-row' : '';
            
            row.innerHTML = `
                <td>${user.id}</td>
                <td>${user.username || 'N/A'}</td>
                <td>${user.email || 'N/A'}</td>
                <td><span class="role-badge ${user.role?.toLowerCase()}">${user.role || 'User'}</span></td>
                <td>${formatStorageSize(user.storage_mb || 0)}</td>
                <td class="${isOverLimit ? 'over-limit' : ''}">${formatStorageSize(user.used_storage_mb || 0)}</td>
                <td class="${availableStorage < 0 ? 'negative-storage' : ''}">${formatStorageSize(availableStorage)}</td>
                <td>
                    <div class="usage-bar-container">
                        <div class="usage-bar ${storageClass}" style="width: ${Math.min(usagePercentage, 100)}%"></div>
                        <span class="usage-text ${storageClass}">${usagePercentage}%</span>
                    </div>
                    <div class="storage-status ${storageClass}">${storageStatus}</div>
                </td>
                <td>${user.files_shared || 0}</td>
                <td>
                    <span class="status-badge ${status}">
                        ${status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>${createdDate}</td>
                <td>
                    <button class="action-btn" onclick="showUserDetails(${user.id})">View Details</button>
                    ${user.role === 'Administrator' ? `
                        <button class="action-btn status-btn" onclick="toggleUserStatus(${user.id}, '${status}')">
                            ${status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                    ` : ''}
                </td>
            `;
            
            // Add the admin class to the row
            if (isAdmin) {
                row.className = 'admin-user-row';
            }
            tbody.appendChild(row);
        });
        console.log('Users rendered successfully');
    }

    renderAnalytics(users) {
        if (!users || users.length === 0) {
            // Use default data if no users available
            this.renderAnalyticsCharts(null);
            return;
        }
        
        console.log('Rendering analytics for', users.length, 'users');
        
        // Calculate analytics statistics with corrected storage data
        const totalRecords = users.reduce((sum, user) => sum + (user.files_shared || 0), 0) + users.length;
        const totalStorageMB = users.reduce((sum, user) => sum + (user.used_storage_mb || 0), 0);
        const dbSize = (totalStorageMB / 1024).toFixed(2); // Convert MB to GB
        const activeUsers = users.filter(user => user.status === 'active').length;
        const avgStorageUsage = Math.round(users.reduce((sum, user) => {
            const usage = user.storage_mb > 0 ? ((user.used_storage_mb / user.storage_mb) * 100) : 0;
            return sum + usage;
        }, 0) / users.length);
        
        console.log('Analytics stats:', {
            totalRecords,
            totalStorageMB,
            dbSize,
            activeUsers,
            avgStorageUsage
        });
        
        // Update analytics stats
        document.getElementById('analytics-total-records').textContent = totalRecords;
        document.getElementById('analytics-db-size').textContent = dbSize + ' GB';
        document.getElementById('analytics-active-users').textContent = activeUsers;
        document.getElementById('analytics-storage-usage').textContent = avgStorageUsage + '%';
        
        // Render charts
        this.renderAnalyticsCharts(users);
    }
    
    renderAnalyticsCharts(users, charts) {
        // Use fallback data if no users available
        const chartData = users || [
            { username: 'admin', used_storage_mb: 231.07, storage_mb: 50000, files_shared: 0, role: 'Administrator' },
            { username: 'swapnilk.kadam01', used_storage_mb: 231.07, storage_mb: 50000, files_shared: 0, role: 'User' },
            { username: 'swapnilk.', used_storage_mb: 0, storage_mb: 50000, files_shared: 0, role: 'User' }
        ];
        
        // User Storage Distribution Chart
        const storageCtx = document.getElementById('userStorageChart');
        if (storageCtx) {
            const ctx = storageCtx.getContext('2d');
            if (charts.userStorageChart) charts.userStorageChart.destroy();
            
            const storageData = chartData.map(user => ({
                name: user.username,
                used: user.used_storage_mb || 0,
                available: (user.storage_mb || 50000) - (user.used_storage_mb || 0)
            }));
            
            charts.userStorageChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: storageData.map(d => d.name),
                    datasets: [
                        {
                            label: 'Used Storage (MB)',
                            data: storageData.map(d => d.used),
                            backgroundColor: '#667eea'
                        },
                        {
                            label: 'Available Storage (MB)',
                            data: storageData.map(d => d.available),
                            backgroundColor: '#e9ecef'
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: { stacked: true },
                        y: { stacked: true, beginAtZero: true }
                    },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top'
                        }
                    }
                }
            });
        }
        
        // User Role Distribution Chart
        const roleCtx = document.getElementById('userRoleChart');
        if (roleCtx) {
            const ctx = roleCtx.getContext('2d');
            if (charts.userRoleChart) charts.userRoleChart.destroy();
            
            const roleCounts = {};
            chartData.forEach(user => {
                const role = user.role || 'User';
                roleCounts[role] = (roleCounts[role] || 0) + 1;
            });
            
            charts.userRoleChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(roleCounts),
                    datasets: [{
                        data: Object.values(roleCounts),
                        backgroundColor: ['#667eea', '#f093fb', '#4facfe', '#00f2fe', '#43e97b']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'right'
                        }
                    }
                }
            });
        }
        
        // Files Shared Chart
        const filesCtx = document.getElementById('filesSharedChart');
        if (filesCtx) {
            const ctx = filesCtx.getContext('2d');
            if (charts.filesSharedChart) charts.filesSharedChart.destroy();
            
            charts.filesSharedChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: chartData.map(u => u.username),
                    datasets: [{
                        label: 'Files Shared',
                        data: chartData.map(u => u.files_shared || 0),
                        backgroundColor: '#43e97b'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true }
                    },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top'
                        }
                    }
                }
            });
        }
        
        // Storage Usage Percentage Chart
        const usageCtx = document.getElementById('storageUsageChart');
        if (usageCtx) {
            const ctx = usageCtx.getContext('2d');
            if (charts.storageUsageChart) charts.storageUsageChart.destroy();
            
            const usagePercentages = chartData.map(user => {
                const usage = user.storage_mb > 0 ? (user.used_storage_mb / user.storage_mb * 100) : 0;
                return Math.round(usage);
            });
            
            charts.storageUsageChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: chartData.map(u => u.username),
                    datasets: [{
                        label: 'Storage Usage %',
                        data: usagePercentages,
                        borderColor: '#fa709a',
                        backgroundColor: 'rgba(250, 112, 154, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { 
                            beginAtZero: true,
                            max: 100
                        }
                    },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top'
                        }
                    }
                }
            });
        }
    }

    showUserDetails(data) {
        const modal = document.getElementById('userModal');
        const modalContent = document.getElementById('user-modal-content');
        
        document.getElementById('modal-user-name').textContent = data.user.username || data.user.name || 'User Details';
        
        let detailsHtml = `
            <div class="modal-header">
                <h3>User Details: ${data.user.username || data.user.name}</h3>
                <span class="close-btn" onclick="closeUserModal()">&times;</span>
            </div>
            <div class="modal-body">
                <div class="user-info-grid">
                    <div class="info-item">
                        <span class="info-label">Email:</span>
                        <span class="info-value">${data.user.email || 'N/A'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Role:</span>
                        <span class="info-value">${data.user.role || 'User'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Storage Usage:</span>
                        <span class="info-value">${formatStorageSize(data.user.used_storage_mb || 0)} / ${formatStorageSize(data.user.storage_mb || 0)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Storage Percentage:</span>
                        <span class="info-value">${data.user.storage_usage_percentage || 0}%</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Available Storage:</span>
                        <span class="info-value">${formatStorageSize(data.user.available_storage_mb || 0)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Files Shared:</span>
                        <span class="info-value">${data.user.files_shared || 0}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Status:</span>
                        <span class="info-value">${data.user.status || 'active'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Member Since:</span>
                        <span class="info-value">${data.user.created_at ? new Date(data.user.created_at).toLocaleDateString() : 'N/A'}</span>
                    </div>
                </div>
                
                <h4 style="margin-top: 20px;">Shared Files</h4>
        `;
        
        if (data.files && data.files.length > 0) {
            detailsHtml += `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Filename</th>
                            <th>Size (MB)</th>
                            <th>Type</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            
            data.files.forEach(file => {
                detailsHtml += `
                    <tr>
                        <td>${file.filename}</td>
                        <td>${file.size_mb || 0}</td>
                        <td>${file.file_type || 'Unknown'}</td>
                        <td>${file.shared_date ? new Date(file.shared_date).toLocaleDateString() : 'N/A'}</td>
                    </tr>
                `;
            });
            
            detailsHtml += `
                    </tbody>
                </table>
            `;
        } else {
            detailsHtml += '<p>No files shared yet.</p>';
        }
        
        modalContent.innerHTML = detailsHtml;
        modal.style.display = 'block';
    }
}

module.exports = UserView;
