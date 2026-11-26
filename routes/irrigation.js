/**
 * AgriSmart Irrigation Management Routes
 * Handles watering schedules, water quantity tracking, and execution logs
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/irrigation - List irrigation schedules
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { status, farm_id } = req.query;

    let query = `
      SELECT i.*, f.farm_name, c.crop_name
      FROM irrigation i
      JOIN farms f ON i.farm_id = f.id
      LEFT JOIN crops c ON i.crop_id = c.id
      WHERE i.user_id = ?
    `;
    const params = [userId];

    if (status) {
      query += ` AND i.status = ?`;
      params.push(status);
    }
    if (farm_id) {
      query += ` AND i.farm_id = ?`;
      params.push(farm_id);
    }

    query += ` ORDER BY i.irrigation_date ASC, i.irrigation_time ASC`;

    const schedules = db.prepare(query).all(...params);
    return res.json({ success: true, schedules });
  } catch (error) {
    console.error('Fetch irrigation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch irrigation schedules.' });
  }
});

// POST /api/irrigation - Add new schedule
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { farm_id, crop_id, irrigation_date, irrigation_time, water_quantity, method, notes, status } = req.body;

    if (!farm_id || !irrigation_date) {
      return res.status(400).json({ success: false, message: 'Farm and irrigation date are required.' });
    }

    // Verify farm ownership
    const farm = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farm_id, userId);
    if (!farm) {
      return res.status(400).json({ success: false, message: 'Invalid farm selected.' });
    }

    const stmt = db.prepare(`
      INSERT INTO irrigation (
        user_id, farm_id, crop_id, irrigation_date, irrigation_time,
        water_quantity, method, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      userId,
      farm_id,
      crop_id || null,
      irrigation_date,
      irrigation_time || '06:00',
      water_quantity ? parseFloat(water_quantity) : 0,
      method ? method.trim() : 'Drip Irrigation',
      status || 'Scheduled',
      notes ? notes.trim() : ''
    );

    const created = db.prepare(`
      SELECT i.*, f.farm_name, c.crop_name
      FROM irrigation i
      JOIN farms f ON i.farm_id = f.id
      LEFT JOIN crops c ON i.crop_id = c.id
      WHERE i.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Irrigation scheduled successfully!',
      schedule: created
    });
  } catch (error) {
    console.error('Create irrigation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to schedule irrigation.' });
  }
});

// PUT /api/irrigation/:id - Update schedule or mark complete
router.put('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const scheduleId = req.params.id;
    const { farm_id, crop_id, irrigation_date, irrigation_time, water_quantity, method, status, notes } = req.body;

    const existing = db.prepare('SELECT id FROM irrigation WHERE id = ? AND user_id = ?').get(scheduleId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Schedule not found or unauthorized.' });
    }

    const stmt = db.prepare(`
      UPDATE irrigation SET
        farm_id = COALESCE(?, farm_id),
        crop_id = ?,
        irrigation_date = COALESCE(?, irrigation_date),
        irrigation_time = COALESCE(?, irrigation_time),
        water_quantity = COALESCE(?, water_quantity),
        method = COALESCE(?, method),
        status = COALESCE(?, status),
        notes = COALESCE(?, notes)
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      farm_id || null,
      crop_id || null,
      irrigation_date,
      irrigation_time,
      water_quantity ? parseFloat(water_quantity) : null,
      method,
      status,
      notes,
      scheduleId,
      userId
    );

    const updated = db.prepare(`
      SELECT i.*, f.farm_name, c.crop_name
      FROM irrigation i
      JOIN farms f ON i.farm_id = f.id
      LEFT JOIN crops c ON i.crop_id = c.id
      WHERE i.id = ?
    `).get(scheduleId);

    return res.json({
      success: true,
      message: 'Irrigation schedule updated successfully!',
      schedule: updated
    });
  } catch (error) {
    console.error('Update irrigation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update schedule.' });
  }
});

// DELETE /api/irrigation/:id
router.delete('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const scheduleId = req.params.id;

    const existing = db.prepare('SELECT id FROM irrigation WHERE id = ? AND user_id = ?').get(scheduleId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Schedule not found or unauthorized.' });
    }

    db.prepare('DELETE FROM irrigation WHERE id = ? AND user_id = ?').run(scheduleId, userId);

    return res.json({ success: true, message: 'Irrigation schedule deleted.' });
  } catch (error) {
    console.error('Delete irrigation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete schedule.' });
  }
});

module.exports = router;

