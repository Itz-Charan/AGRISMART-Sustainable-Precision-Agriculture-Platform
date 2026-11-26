/**
 * AgriSmart Fertilizer Management Routes
 * Handles fertilizer application logs, dosage tracking, and history
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/fertilizers - List all fertilizer applications
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { fertilizer_type, search } = req.query;

    let query = `
      SELECT f.*, fm.farm_name, c.crop_name
      FROM fertilizers f
      JOIN farms fm ON f.farm_id = fm.id
      LEFT JOIN crops c ON f.crop_id = c.id
      WHERE f.user_id = ?
    `;
    const params = [userId];

    if (fertilizer_type) {
      query += ` AND f.fertilizer_type = ?`;
      params.push(fertilizer_type);
    }
    if (search) {
      query += ` AND (f.fertilizer_name LIKE ? OR fm.farm_name LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    query += ` ORDER BY f.application_date DESC`;

    const records = db.prepare(query).all(...params);
    return res.json({ success: true, fertilizers: records });
  } catch (error) {
    console.error('Fetch fertilizers error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve fertilizer logs.' });
  }
});

// POST /api/fertilizers - Add record
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { farm_id, crop_id, fertilizer_name, fertilizer_type, quantity, application_date, method, notes } = req.body;

    if (!farm_id || !fertilizer_name || !application_date || quantity === undefined) {
      return res.status(400).json({ success: false, message: 'Farm, fertilizer name, quantity, and date are required.' });
    }

    // Verify farm ownership
    const farm = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farm_id, userId);
    if (!farm) {
      return res.status(400).json({ success: false, message: 'Selected farm does not belong to you.' });
    }

    const stmt = db.prepare(`
      INSERT INTO fertilizers (
        user_id, farm_id, crop_id, fertilizer_name, fertilizer_type,
        quantity, application_date, method, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      userId,
      farm_id,
      crop_id || null,
      fertilizer_name.trim(),
      fertilizer_type || 'Organic',
      parseFloat(quantity) || 0,
      application_date,
      method ? method.trim() : 'Broadcasting',
      notes ? notes.trim() : ''
    );

    const created = db.prepare(`
      SELECT f.*, fm.farm_name, c.crop_name
      FROM fertilizers f
      JOIN farms fm ON f.farm_id = fm.id
      LEFT JOIN crops c ON f.crop_id = c.id
      WHERE f.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Fertilizer record added successfully!',
      fertilizer: created
    });
  } catch (error) {
    console.error('Add fertilizer error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add fertilizer log.' });
  }
});

// PUT /api/fertilizers/:id - Update record
router.put('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const recordId = req.params.id;
    const { farm_id, crop_id, fertilizer_name, fertilizer_type, quantity, application_date, method, notes } = req.body;

    const existing = db.prepare('SELECT id FROM fertilizers WHERE id = ? AND user_id = ?').get(recordId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Record not found or unauthorized.' });
    }

    const stmt = db.prepare(`
      UPDATE fertilizers SET
        farm_id = COALESCE(?, farm_id),
        crop_id = ?,
        fertilizer_name = COALESCE(?, fertilizer_name),
        fertilizer_type = COALESCE(?, fertilizer_type),
        quantity = COALESCE(?, quantity),
        application_date = COALESCE(?, application_date),
        method = COALESCE(?, method),
        notes = COALESCE(?, notes)
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      farm_id || null,
      crop_id || null,
      fertilizer_name,
      fertilizer_type,
      quantity ? parseFloat(quantity) : null,
      application_date,
      method,
      notes,
      recordId,
      userId
    );

    const updated = db.prepare(`
      SELECT f.*, fm.farm_name, c.crop_name
      FROM fertilizers f
      JOIN farms fm ON f.farm_id = fm.id
      LEFT JOIN crops c ON f.crop_id = c.id
      WHERE f.id = ?
    `).get(recordId);

    return res.json({
      success: true,
      message: 'Fertilizer record updated successfully!',
      fertilizer: updated
    });
  } catch (error) {
    console.error('Update fertilizer error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update fertilizer record.' });
  }
});

// DELETE /api/fertilizers/:id
router.delete('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const recordId = req.params.id;

    const existing = db.prepare('SELECT id FROM fertilizers WHERE id = ? AND user_id = ?').get(recordId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Record not found or unauthorized.' });
    }

    db.prepare('DELETE FROM fertilizers WHERE id = ? AND user_id = ?').run(recordId, userId);

    return res.json({ success: true, message: 'Fertilizer record deleted successfully.' });
  } catch (error) {
    console.error('Delete fertilizer error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete fertilizer record.' });
  }
});

module.exports = router;

