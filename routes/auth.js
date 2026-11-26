/**
 * AgriSmart Authentication Routes
 * Handles farmer registration, login, session status, and logout
 */
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

// POST /api/auth/register
router.post('/register', (req, res) => {
  try {
    const { full_name, email, phone, password, confirm_password, farm_location } = req.body;

    // Validate inputs
    if (!full_name || !email || !password || !confirm_password) {
      return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    // Check if user already exists
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists. Please log in.' });
    }

    // Hash password
    const saltRounds = 10;
    const password_hash = bcrypt.hashSync(password, saltRounds);

    // Insert user into SQLite
    const insertStmt = db.prepare(`
      INSERT INTO users (full_name, email, phone, password_hash, farm_location)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = insertStmt.run(
      full_name.trim(),
      cleanEmail,
      phone ? phone.trim() : null,
      password_hash,
      farm_location ? farm_location.trim() : null
    );

    const newUserId = result.lastInsertRowid;

    // Auto-login session
    req.session.userId = newUserId;
    req.session.userName = full_name.trim();
    req.session.userEmail = cleanEmail;

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully! Welcome to AgriSmart.',
      user: {
        id: newUserId,
        full_name: full_name.trim(),
        email: cleanEmail,
        phone: phone ? phone.trim() : null,
        farm_location: farm_location ? farm_location.trim() : null
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error during registration.' });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide both email and password.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Query user by email
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Verify password hash
    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Set secure server session
    req.session.userId = user.id;
    req.session.userName = user.full_name;
    req.session.userEmail = user.email;

    return res.json({
      success: true,
      message: `Welcome back, ${user.full_name}!`,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        farm_location: user.farm_location
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error during login.' });
  }
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ success: false, authenticated: false });
  }

  try {
    const user = db.prepare('SELECT id, full_name, email, phone, farm_location, created_at FROM users WHERE id = ?').get(req.session.userId);
    if (!user) {
      req.session.destroy();
      return res.status(401).json({ success: false, authenticated: false });
    }
    return res.json({ success: true, authenticated: true, user });
  } catch (error) {
    console.error('Auth check error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ success: false, message: 'Failed to log out.' });
    }
    res.clearCookie('connect.sid');
    return res.json({ success: true, message: 'Logged out successfully.' });
  });
});

module.exports = router;

