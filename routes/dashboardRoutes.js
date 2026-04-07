const DashboardController = require('../controllers/dashboardController');

function setupDashboardRoutes(app, pool) {
    const dashboardController = new DashboardController(pool);

    app.get('/api/dashboard/stats', dashboardController.getDashboardStats.bind(dashboardController));
    app.get('/api/tables', dashboardController.getTables.bind(dashboardController));
    app.get('/api/table/:tableName', dashboardController.getTableData.bind(dashboardController));
}

module.exports = setupDashboardRoutes;
