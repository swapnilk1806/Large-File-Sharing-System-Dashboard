const UserController = require('../controllers/userController');

function setupUserRoutes(app, pool) {
    const userController = new UserController(pool);

    app.get('/api/users', userController.getUsers.bind(userController));
    app.get('/api/user/:userId', userController.getUserById.bind(userController));
    app.put('/api/user/:userId/status', userController.updateUserStatus.bind(userController));
    app.delete('/api/file/:fileId', userController.deleteFile.bind(userController));
}

module.exports = setupUserRoutes;
