const AuthController = require('../controllers/authController');

function setupAuthRoutes(app, pool) {
    const authController = new AuthController(pool);

    app.post('/api/auth/register', authController.register.bind(authController));
    app.post('/api/auth/login', authController.login.bind(authController));
    app.post('/api/auth/change-password', authController.changePassword.bind(authController));
}

module.exports = setupAuthRoutes;
