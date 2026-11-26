/**
 * AgriSmart Tasks Management Routes
 * Daily farm activity planning, priority management, and completion tracking
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/tasks - Fetch all tasks for current farmer
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { status, priority } = req.query;

    let query = `
      SELECT t.*, f.farm_name, c.crop_name
      FROM tasks t
      LEFT JOIN farms f ON t.farm_id = f.id
      LEFT JOIN crops c ON t.crop_id = c.id
      WHERE t.user_id = ?
    `;
    const params = [userId];

    if (status) {
      query += ` AND t.status = ?`;
      params.push(status);
    }
    if (priority) {
      query += ` AND t.priority = ?`;
      params.push(priority);
    }

    query += ` ORDER BY t.due_date ASC, t.created_at DESC`;

    const tasks = db.prepare(query).all(...params);
    return res.json({ success: true, tasks });
  } catch (error) {
    console.error('Fetch tasks error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve tasks.' });
  }
});

// POST /api/tasks - Create new farming task
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { farm_id, crop_id, title, description, due_date, priority, status } = req.body;

    if (!title || !due_date) {
      return res.status(400).json({ success: false, message: 'Task title and due date are required.' });
    }

    // Optional farm verification
    if (farm_id) {
      const farm = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farm_id, userId);
      if (!farm) {
        return res.status(400).json({ success: false, message: 'Selected farm does not belong to you.' });
      }
    }

    const stmt = db.prepare(`
      INSERT INTO tasks (
        user_id, farm_id, crop_id, title, description,
        due_date, priority, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      userId,
      farm_id || null,
      crop_id || null,
      title.trim(),
      description ? description.trim() : '',
      due_date,
      priority || 'Medium',
      status || 'Pending'
    );

    const created = db.prepare(`
      SELECT t.*, f.farm_name, c.crop_name
      FROM tasks t
      LEFT JOIN farms f ON t.farm_id = f.id
      LEFT JOIN crops c ON t.crop_id = c.id
      WHERE t.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Task created successfully!',
      task: created
    });
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create task.' });
  }
});

// PUT /api/tasks/:id - Update task or toggle status
router.put('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const taskId = req.params.id;
    const { farm_id, crop_id, title, description, due_date, priority, status } = req.body;

    const existing = db.prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?').get(taskId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found or access denied.' });
    }

    const stmt = db.prepare(`
      UPDATE tasks SET
        farm_id = COALESCE(?, farm_id),
        crop_id = ?,
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        due_date = COALESCE(?, due_date),
        priority = COALESCE(?, priority),
        status = COALESCE(?, status)
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      farm_id || null,
      crop_id || null,
      title,
      description,
      due_date,
      priority,
      status,
      taskId,
      userId
    );

    const updated = db.prepare(`
      SELECT t.*, f.farm_name, c.crop_name
      FROM tasks t
      LEFT JOIN farms f ON t.farm_id = f.id
      LEFT JOIN crops c ON t.crop_id = c.id
      WHERE t.id = ?
    `).get(taskId);

    return res.json({
      success: true,
      message: 'Task updated successfully!',
      task: updated
    });
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update task.' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const taskId = req.params.id;

    const existing = db.prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?').get(taskId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found or access denied.' });
    }

    db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(taskId, userId);

    return res.json({ success: true, message: 'Task removed.' });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete task.' });
  }
});

module.exports = router;

