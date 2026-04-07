// Authentication middleware
function authenticateToken(req, res, next) {
    const token = req.headers.authorization || req.headers.Authorization;
    
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    
    try {
        // Simple token validation (in production, use proper JWT verification)
        const decoded = Buffer.from(token, 'base64').toString('utf-8');
        const [userId, username, timestamp] = decoded.split(':');
        
        // Check if token is recent (24 hours)
        const tokenAge = Date.now() - parseInt(timestamp);
        if (tokenAge > 24 * 60 * 60 * 1000) {
            return res.status(401).json({ error: 'Token expired' });
        }
        
        // Attach user info to request
        req.user = {
            id: parseInt(userId),
            username: username
        };
        
        next();
    } catch (error) {
        console.error('Token validation error:', error.message);
        return res.status(401).json({ error: 'Invalid token' });
    }
}

// Middleware to check if user is authenticated (for frontend routes)
function checkAuth(req, res, next) {
    const token = req.headers.authorization || req.headers.Authorization;
    
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    
    try {
        const decoded = Buffer.from(token, 'base64').toString('utf-8');
        const [userId, username, timestamp] = decoded.split(':');
        
        // Check if token is recent (24 hours)
        const tokenAge = Date.now() - parseInt(timestamp);
        if (tokenAge > 24 * 60 * 60 * 1000) {
            return res.status(401).json({ error: 'Token expired' });
        }
        
        req.user = {
            id: parseInt(userId),
            username: username
        };
        
        next();
    } catch (error) {
        console.error('Auth check error:', error.message);
        return res.status(401).json({ error: 'Invalid token' });
    }
}

module.exports = {
    authenticateToken,
    checkAuth
};
