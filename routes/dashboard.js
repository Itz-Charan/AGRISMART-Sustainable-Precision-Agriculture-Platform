/**
 * AgriSmart Dashboard & Analytics Routes
 * Provides calculated metrics, statistics, and chart datasets directly from SQLite records
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// GET /api/dashboard/stats - Real-time statistics from SQLite
router.get('/stats', (req, res) => {
  try {
    const userId = req.session.userId;

    // 1. Total Farms
    const totalFarms = db.prepare('SELECT COUNT(*) as count FROM farms WHERE user_id = ?').get(userId).count;

    // 2. Total Crops
    const totalCrops = db.prepare('SELECT COUNT(*) as count FROM crops WHERE user_id = ?').get(userId).count;

    // 3. Pending Tasks
    const pendingTasks = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status != 'Completed'").get(userId).count;
    const completedTasks = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'Completed'").get(userId).count;

    // 4. Monthly Expenses (current month)
    const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
    const monthlyExpenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses 
      WHERE user_id = ? AND strftime('%Y-%m', expense_date) = ?
    `).get(userId, currentMonth).total;

    // Total Lifetime Expenses
    const totalExpenses = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ?').get(userId).total;

    // Total Land Area
    const totalArea = db.prepare('SELECT COALESCE(SUM(area), 0) as total FROM farms WHERE user_id = ?').get(userId).total;

    // 5. Crop Distribution for Chart
    const cropDistribution = db.prepare(`
      SELECT crop_name, COUNT(*) as count, COALESCE(SUM(cultivated_area), 0) as area
      FROM crops
      WHERE user_id = ?
      GROUP BY crop_name
      ORDER BY count DESC
    `).all(userId);

    // 6. Monthly Expenses Trend (for line/bar chart - last 6 months)
    const monthlyExpenseTrend = db.prepare(`
      SELECT strftime('%Y-%m', expense_date) as month, SUM(amount) as total
      FROM expenses
      WHERE user_id = ?
      GROUP BY strftime('%Y-%m', expense_date)
      ORDER BY month ASC
      LIMIT 6
    `).all(userId);

    // 7. Category-wise Expenses for Doughnut Chart
    const categoryExpenses = db.prepare(`
      SELECT category, SUM(amount) as total
      FROM expenses
      WHERE user_id = ?
      GROUP BY category
      ORDER BY total DESC
    `).all(userId);

    // 8. Upcoming Irrigation (next 5)
    const upcomingIrrigation = db.prepare(`
      SELECT i.*, f.farm_name, c.crop_name
      FROM irrigation i
      JOIN farms f ON i.farm_id = f.id
      LEFT JOIN crops c ON i.crop_id = c.id
      WHERE i.user_id = ? AND i.status = 'Scheduled'
      ORDER BY i.irrigation_date ASC, i.irrigation_time ASC
      LIMIT 5
    `).all(userId);

    // 9. Pending Tasks (next 5)
    const topTasks = db.prepare(`
      SELECT t.*, f.farm_name, c.crop_name
      FROM tasks t
      LEFT JOIN farms f ON t.farm_id = f.id
      LEFT JOIN crops c ON t.crop_id = c.id
      WHERE t.user_id = ? AND t.status != 'Completed'
      ORDER BY t.due_date ASC
      LIMIT 5
    `).all(userId);

    // 10. Farm Summary
    const farmsList = db.prepare(`
      SELECT f.*, 
        (SELECT COUNT(*) FROM crops c WHERE c.farm_id = f.id) as crop_count
      FROM farms f
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
      LIMIT 4
    `).all(userId);

    // 11. Farm-wise Expense Breakdown (for Reports page)
    const farmExpenses = db.prepare(`
      SELECT f.farm_name, COALESCE(SUM(e.amount), 0) as total
      FROM farms f
      LEFT JOIN expenses e ON f.id = e.farm_id AND e.user_id = ?
      WHERE f.user_id = ?
      GROUP BY f.id
      ORDER BY total DESC
    `).all(userId, userId);

    return res.json({
      success: true,
      stats: {
        totalFarms,
        totalCrops,
        pendingTasks,
        completedTasks,
        totalTasks: pendingTasks + completedTasks,
        monthlyExpenses,
        totalExpenses,
        totalArea
      },
      charts: {
        cropDistribution,
        monthlyExpenseTrend,
        categoryExpenses,
        farmExpenses
      },
      upcomingIrrigation,
      topTasks,
      farmsList
    });
  } catch (error) {
    console.error('Dashboard stats calculation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to calculate dashboard statistics.' });
  }
});

module.exports = router;

