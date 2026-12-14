const jwt = require('jsonwebtoken');
const pool = require('../db');
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({
    error: 'Please log in to continue.'
  });
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      error: 'Your session has expired. Please log in again.'
    });
  }
  try {
    // Read the current account role and status so deactivated accounts or changed roles
    // take effect immediately instead of waiting for the token to expire.
    const result = await pool.query('SELECT user_id, full_name, username, role, is_active FROM app_user WHERE user_id=$1', [decoded.user_id]);
    const account = result.rows[0];
    if (!account || !account.is_active) {
      return res.status(401).json({
        error: 'This account is inactive. Contact the administrator.'
      });
    }
    req.user = account;
    next();
  } catch (error) {
    next(error);
  }
}
function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'You do not have permission to perform this action.'
      });
    }
    next();
  };
}
module.exports = {
  authenticate,
  allowRoles
};
