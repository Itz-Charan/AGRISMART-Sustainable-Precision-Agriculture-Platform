/**
 * AgriSmart Authentication Middleware
 * Protects private API endpoints by ensuring an active session exists
 */
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.status(401).json({
    success: false,
    message: 'Unauthorized access. Please login to continue.'
  });
}

module.exports = {
  isAuthenticated
};

