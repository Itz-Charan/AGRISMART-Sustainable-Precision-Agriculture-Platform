/**
 * AgriSmart Farmer Profile and Settings Route
 * Handles user profile updates and secure password changes
 */
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/profile
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const user = db.prepare(`
      SELECT id, full_name, email, phone, farm_location, created_at,
        (SELECT COUNT(*) FROM farms WHERE user_id = ?) as total_farms,
        (SELECT COUNT(*) FROM crops WHERE user_id = ?) as total_crops
      FROM users
      WHERE id = ?
    `).get(userId, userId, userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    return res.json({ success: true, user });
  } catch (error) {
    console.error('Fetch profile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve profile.' });
  }
});

// PUT /api/profile - Update personal & farm location details
router.put('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { full_name, phone, farm_location } = req.body;

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
    }

    const stmt = db.prepare(`
      UPDATE users SET
        full_name = ?,
        phone = ?,
        farm_location = ?
      WHERE id = ?
    `);

    stmt.run(
      full_name.trim(),
      phone ? phone.trim() : null,
      farm_location ? farm_location.trim() : null,
      userId
    );

    // Update active session name
    req.session.userName = full_name.trim();

    const updated = db.prepare('SELECT id, full_name, email, phone, farm_location FROM users WHERE id = ?').get(userId);

    return res.json({
      success: true,
      message: 'Profile details updated successfully!',
      user: updated
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
});

// POST /api/profile/change-password
router.post('/change-password', (req, res) => {
  try {
    const userId = req.session.userId;
    const { current_password, new_password, confirm_password } = req.body;

    if (!current_password || !new_password || !confirm_password) {
      return res.status(400).json({ success: false, message: 'Please fill in all password fields.' });
    }

    if (new_password.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({ success: false, message: 'New passwords do not match.' });
    }

    // Verify current password
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = bcrypt.compareSync(current_password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    // Hash new password and save
    const newHash = bcrypt.hashSync(new_password, 10);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, userId);

    return res.json({
      success: true,
      message: 'Password changed successfully! Keep it secure.'
    });
  } catch (error) {
    console.error('Password change error:', error);
    return res.status(500).json({ success: false, message: 'Failed to change password.' });
  }
});

module.exports = router;

