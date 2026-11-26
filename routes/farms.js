/**
 * AgriSmart Farms Route
 * Full CRUD operations for managing farmer land/plots
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

// Protect all farm routes
router.use(isAuthenticated);

// GET /api/farms - Fetch all farms for the logged-in user
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const search = req.query.search ? `%${req.query.search.trim()}%` : null;

    let farms;
    if (search) {
      farms = db.prepare(`
        SELECT f.*, 
          (SELECT COUNT(*) FROM crops c WHERE c.farm_id = f.id) as crop_count,
          (SELECT COALESCE(SUM(cultivated_area), 0) FROM crops c WHERE c.farm_id = f.id) as used_area
        FROM farms f
        WHERE f.user_id = ? AND (f.farm_name LIKE ? OR f.location LIKE ? OR f.soil_type LIKE ?)
        ORDER BY f.created_at DESC
      `).all(userId, search, search, search);
    } else {
      farms = db.prepare(`
        SELECT f.*, 
          (SELECT COUNT(*) FROM crops c WHERE c.farm_id = f.id) as crop_count,
          (SELECT COALESCE(SUM(cultivated_area), 0) FROM crops c WHERE c.farm_id = f.id) as used_area
        FROM farms f
        WHERE f.user_id = ?
        ORDER BY f.created_at DESC
      `).all(userId);
    }

    return res.json({ success: true, farms });
  } catch (error) {
    console.error('Fetch farms error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve farms.' });
  }
});

// GET /api/farms/:id - Get a single farm
router.get('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const farm = db.prepare('SELECT * FROM farms WHERE id = ? AND user_id = ?').get(req.params.id, userId);

    if (!farm) {
      return res.status(404).json({ success: false, message: 'Farm not found or access denied.' });
    }

    return res.json({ success: true, farm });
  } catch (error) {
    console.error('Get single farm error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch farm details.' });
  }
});

// POST /api/farms - Create a new farm
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { farm_name, location, area, soil_type, irrigation_type, description } = req.body;

    if (!farm_name || !location || area === undefined || area === null || area === '') {
      return res.status(400).json({ success: false, message: 'Farm name, location, and total area are required.' });
    }

    const numericArea = parseFloat(area);
    if (isNaN(numericArea) || numericArea <= 0) {
      return res.status(400).json({ success: false, message: 'Area must be a valid positive number.' });
    }

    const stmt = db.prepare(`
      INSERT INTO farms (user_id, farm_name, location, area, soil_type, irrigation_type, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      userId,
      farm_name.trim(),
      location.trim(),
      numericArea,
      soil_type ? soil_type.trim() : 'Alluvial / Loamy',
      irrigation_type ? irrigation_type.trim() : 'Drip Irrigation',
      description ? description.trim() : ''
    );

    const createdFarm = db.prepare('SELECT * FROM farms WHERE id = ?').get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Farm added successfully!',
      farm: createdFarm
    });
  } catch (error) {
    console.error('Create farm error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add new farm.' });
  }
});

// PUT /api/farms/:id - Update an existing farm
router.put('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const farmId = req.params.id;
    const { farm_name, location, area, soil_type, irrigation_type, description } = req.body;

    // Check ownership
    const existing = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farmId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Farm not found or access denied.' });
    }

    if (!farm_name || !location || area === undefined || area === '') {
      return res.status(400).json({ success: false, message: 'Farm name, location, and total area are required.' });
    }

    const numericArea = parseFloat(area);
    if (isNaN(numericArea) || numericArea <= 0) {
      return res.status(400).json({ success: false, message: 'Area must be a valid positive number.' });
    }

    const stmt = db.prepare(`
      UPDATE farms 
      SET farm_name = ?, location = ?, area = ?, soil_type = ?, irrigation_type = ?, description = ?
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      farm_name.trim(),
      location.trim(),
      numericArea,
      soil_type ? soil_type.trim() : 'Alluvial / Loamy',
      irrigation_type ? irrigation_type.trim() : 'Drip Irrigation',
      description ? description.trim() : '',
      farmId,
      userId
    );

    const updated = db.prepare('SELECT * FROM farms WHERE id = ?').get(farmId);

    return res.json({
      success: true,
      message: 'Farm updated successfully!',
      farm: updated
    });
  } catch (error) {
    console.error('Update farm error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update farm details.' });
  }
});

// DELETE /api/farms/:id - Delete a farm
router.delete('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const farmId = req.params.id;

    // Check ownership
    const existing = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farmId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Farm not found or access denied.' });
    }

    // Cascading delete is handled automatically by SQLite foreign key pragma,
    // but explicit deletion of related records ensures safe consistency
    db.prepare('DELETE FROM expenses WHERE farm_id = ? AND user_id = ?').run(farmId, userId);
    db.prepare('DELETE FROM tasks WHERE farm_id = ? AND user_id = ?').run(farmId, userId);
    db.prepare('DELETE FROM fertilizers WHERE farm_id = ? AND user_id = ?').run(farmId, userId);
    db.prepare('DELETE FROM irrigation WHERE farm_id = ? AND user_id = ?').run(farmId, userId);
    db.prepare('DELETE FROM crops WHERE farm_id = ? AND user_id = ?').run(farmId, userId);
    db.prepare('DELETE FROM farms WHERE id = ? AND user_id = ?').run(farmId, userId);

    return res.json({
      success: true,
      message: 'Farm and associated crop records deleted successfully.'
    });
  } catch (error) {
    console.error('Delete farm error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete farm.' });
  }
});

module.exports = router;

