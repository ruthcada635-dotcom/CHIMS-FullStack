const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const {
  authenticate
} = require('../middleware/auth');
const router = express.Router();
router.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    if (!username || !password || username.length > 80 || password.length > 200) return res.status(400).json({
      error: 'Enter a valid username and password.'
    });
    const result = await pool.query('SELECT user_id, full_name, username, password_hash, role, is_active FROM app_user WHERE username=$1 LIMIT 1', [username]);
    const user = result.rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({
      error: 'Incorrect username or password.'
    });
    const token = jwt.sign({
      user_id: user.user_id,
      full_name: user.full_name,
      username: user.username,
      role: user.role
    }, process.env.JWT_SECRET, {
      expiresIn: '8h'
    });
    res.json({
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        username: user.username,
        role: user.role
      }
    });
  } catch (e) {
    next(e);
  }
});
router.get('/me', authenticate, (req, res) => res.json({
  user: req.user
}));
module.exports = router;
