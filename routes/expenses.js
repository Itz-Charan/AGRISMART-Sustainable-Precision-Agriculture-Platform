/**
 * AgriSmart Expense Management Routes
 * Agricultural input cost recording, category tracking, and financial analytics
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/expenses - List expenses with category summary
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { category, farm_id, search } = req.query;

    let query = `
      SELECT e.*, f.farm_name
      FROM expenses e
      LEFT JOIN farms f ON e.farm_id = f.id
      WHERE e.user_id = ?
    `;
    const params = [userId];

    if (category) {
      query += ` AND e.category = ?`;
      params.push(category);
    }
    if (farm_id) {
      query += ` AND e.farm_id = ?`;
      params.push(farm_id);
    }
    if (search) {
      query += ` AND (e.title LIKE ? OR e.description LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    query += ` ORDER BY e.expense_date DESC, e.created_at DESC`;

    const expenses = db.prepare(query).all(...params);

    // Calculate totals
    const totalResult = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ?').get(userId);
    
    // Category-wise totals
    const categoryTotals = db.prepare(`
      SELECT category, SUM(amount) as total, COUNT(*) as count
      FROM expenses
      WHERE user_id = ?
      GROUP BY category
      ORDER BY total DESC
    `).all(userId);

    return res.json({
      success: true,
      expenses,
      totalAmount: totalResult.total,
      categoryTotals
    });
  } catch (error) {
    console.error('Fetch expenses error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve expenses.' });
  }
});

// POST /api/expenses - Add new expense
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const { title, farm_id, category, amount, expense_date, description } = req.body;

    if (!title || !category || amount === undefined || !expense_date) {
      return res.status(400).json({ success: false, message: 'Title, category, amount, and expense date are required.' });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be a positive number.' });
    }

    if (farm_id) {
      const farm = db.prepare('SELECT id FROM farms WHERE id = ? AND user_id = ?').get(farm_id, userId);
      if (!farm) {
        return res.status(400).json({ success: false, message: 'Selected farm does not belong to you.' });
      }
    }

    const stmt = db.prepare(`
      INSERT INTO expenses (user_id, farm_id, title, category, amount, expense_date, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      userId,
      farm_id || null,
      title.trim(),
      category.trim(),
      numAmount,
      expense_date,
      description ? description.trim() : ''
    );

    const created = db.prepare(`
      SELECT e.*, f.farm_name
      FROM expenses e
      LEFT JOIN farms f ON e.farm_id = f.id
      WHERE e.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Expense added successfully!',
      expense: created
    });
  } catch (error) {
    console.error('Add expense error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save expense.' });
  }
});

// PUT /api/expenses/:id - Update expense
router.put('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const expenseId = req.params.id;
    const { title, farm_id, category, amount, expense_date, description } = req.body;

    const existing = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(expenseId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Expense not found or unauthorized.' });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be a positive number.' });
    }

    const stmt = db.prepare(`
      UPDATE expenses SET
        farm_id = COALESCE(?, farm_id),
        title = COALESCE(?, title),
        category = COALESCE(?, category),
        amount = COALESCE(?, amount),
        expense_date = COALESCE(?, expense_date),
        description = COALESCE(?, description)
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      farm_id || null,
      title,
      category,
      numAmount,
      expense_date,
      description,
      expenseId,
      userId
    );

    const updated = db.prepare(`
      SELECT e.*, f.farm_name
      FROM expenses e
      LEFT JOIN farms f ON e.farm_id = f.id
      WHERE e.id = ?
    `).get(expenseId);

    return res.json({
      success: true,
      message: 'Expense record updated!',
      expense: updated
    });
  } catch (error) {
    console.error('Update expense error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update expense.' });
  }
});

// DELETE /api/expenses/:id
router.delete('/:id', (req, res) => {
  try {
    const userId = req.session.userId;
    const expenseId = req.params.id;

    const existing = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(expenseId, userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Expense not found or unauthorized.' });
    }

    db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(expenseId, userId);

    return res.json({ success: true, message: 'Expense deleted successfully.' });
  } catch (error) {
    console.error('Delete expense error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete expense.' });
  }
});

module.exports = router;

