/**
 * AgriSmart Crops Route
 * Full CRUD operations for managing cultivated crops and crop lifecycles
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/crops - List all crops for the logged-in user with farm names
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { farm_id, season, status, search } = req.query;

    let query = `
      SELECT c.*, f.farm_name, f.location as farm_location
      FROM crops c
      JOIN farms f ON c.farm_id = f.id
      WHERE c.user_id = ?
    `;
    const params = [userId];

    if (farm_id) {
      query += ` AND c.farm_id = ?`;
      params.push(farm_id);
    }
    if (season) {
      query += ` AND c.season = ?`;
      params.push(season);
    }
    if (status) {
      query += ` AND c.status = ?`;
      params.push(status);
    }
    if (search) {
      query += ` AND (c.crop_name LIKE ? OR c.crop_type LIKE ? OR c.growth_stage LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY c.created_at DESC`;

    const crops = db.prepare(query).all(...params);
    return res.json({ success: true, crops });
  } catch (error) {
    console.error('Fetch crops error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve crops.' });
  }
});

// GET /api/crops/:id - Single crop
router.get('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const crop = db.prepare(`
      SELECT c.*, f.farm_name 
      FROM crops c
      JOIN farms f ON c.farm_id = f.id
      WHERE c.id = ? AND c.user_id = ?
    `).get(req.params.id, userId);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop record not found or access denied.' });
    }

    return res.json({ success: true, crop });
  } catch (error) {
    console.error('Get crop error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch crop details.' });
  }
});

// POST /api/crops - Add new crop
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const {
      farm_id,
      crop_name,
      crop_type,
      season,
      sowing_date,
      harvest_date,
      cultivated_area,
      growth_stage,
      status
    } = req.body;

    if (!farm_id || !crop_name || cultivated_area === undefined || cultivated_area === '') {
      return res.status(400).json({ success: false, message: 'Farm, crop name, and cultivated area are required.' });
    }

    // Verify farm ownership
    const farm = db.prepare('SELECT id, area FROM farms WHERE id = ? AND user_id = ?').get(farm_id, userId);
    if (!farm) {
      return res.status(400).json({ success: false, message: 'Selected farm does not exist or does not belong to you.' });
    }

    const areaNum = parseFloat(cultivated_area);
    if (isNaN(areaNum) || areaNum <= 0) {
      return res.status(400).json({ success: false, message: 'Cultivated area must be a positive number.' });
    }

    const stmt = db.prepare(`
      INSERT INTO crops (
        user_id, farm_id, crop_name, crop_type, season,
        sowing_date, harvest_date, cultivated_area, growth_stage, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      userId,
      farm_id,
      crop_name.trim(),
      crop_type ? crop_type.trim() : 'Food Grain',
      season ? season.trim() : 'Kharif',
      sowing_date || new Date().toISOString().split('T')[0],
      harvest_date || null,
      areaNum,
      growth_stage ? growth_stage.trim() : 'Vegetative',
      status ? status.trim() : 'Growing'
    );

    const created = db.prepare(`
      SELECT c.*, f.farm_name
      FROM crops c
      JOIN farms f ON c.farm_id = f.id
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Crop added successfully!',
      crop: created
    });
  } catch (error) {
    console.error('Create crop error:', error);
    return res.status(500).json({ success: false, message: 'Failed to record new crop.' });
  }
});

// PUT /api/crops/:id - Update crop
router.put('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const cropId = req.params.id;
    const {
      farm_id,
      crop_name,
      crop_type,
      season,
      sowing_date,
      harvest_date,
      cultivated_area,
      growth_stage,
      status
    } = req.body;

    // Check crop ownership
    const existing = db.prepare('SELECT id FROM crops WHERE id = ? AND user_id = ?').get(cropId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Crop not found or access denied.' });
    }

    // Verify farm ownership if changing farm
    if (farm_id) {
      const farm = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farm_id, userId);
      if (!farm) {
        return res.status(400).json({ success: false, message: 'Selected farm does not belong to you.' });
      }
    }

    const areaNum = parseFloat(cultivated_area);
    if (isNaN(areaNum) || areaNum <= 0) {
      return res.status(400).json({ success: false, message: 'Cultivated area must be a positive number.' });
    }

    const stmt = db.prepare(`
      UPDATE crops SET
        farm_id = COALESCE(?, farm_id),
        crop_name = ?,
        crop_type = ?,
        season = ?,
        sowing_date = ?,
        harvest_date = ?,
        cultivated_area = ?,
        growth_stage = ?,
        status = ?
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      farm_id || null,
      crop_name.trim(),
      crop_type ? crop_type.trim() : 'Food Grain',
      season ? season.trim() : 'Kharif',
      sowing_date,
      harvest_date || null,
      areaNum,
      growth_stage ? growth_stage.trim() : 'Vegetative',
      status ? status.trim() : 'Growing',
      cropId,
      userId
    );

    const updated = db.prepare(`
      SELECT c.*, f.farm_name
      FROM crops c
      JOIN farms f ON c.farm_id = f.id
      WHERE c.id = ?
    `).get(cropId);

    return res.json({
      success: true,
      message: 'Crop details updated successfully!',
      crop: updated
    });
  } catch (error) {
    console.error('Update crop error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update crop.' });
  }
});

// DELETE /api/crops/:id - Remove crop
router.delete('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const cropId = req.params.id;

    const existing = db.prepare('SELECT id FROM crops WHERE id = ? AND user_id = ?').get(cropId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Crop not found or access denied.' });
    }

    db.prepare('DELETE FROM tasks WHERE crop_id = ? AND user_id = ?').run(cropId, userId);
    db.prepare('DELETE FROM fertilizers WHERE crop_id = ? AND user_id = ?').run(cropId, userId);
    db.prepare('DELETE FROM irrigation WHERE crop_id = ? AND user_id = ?').run(cropId, userId);
    db.prepare('DELETE FROM crops WHERE id = ? AND user_id = ?').run(cropId, userId);

    return res.json({
      success: true,
      message: 'Crop record deleted successfully.'
    });
  } catch (error) {
    console.error('Delete crop error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete crop.' });
  }
});

module.exports = router;

