const express = require('express');
const router = express.Router();
const { supabase } = require('./db');
const Transaction = require('./Transaction');

// GET /api/analytics/category-breakdown
router.get('/category-breakdown', async (req, res) => {
  try {
    const { month, year, type = 'expense' } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    const startDate = new Date(targetYear, targetMonth - 1, 1).toISOString();
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59).toISOString();

    const { data: rows, error } = await supabase
      .from(Transaction.TABLE)
      .select('category, amount, categoryIcon')
      .eq('userId', 'default_user')
      .eq('type', type)
      .gte('date', startDate)
      .lte('date', endDate);
    if (error) throw error;

    const grouped = {};
    (rows || []).forEach((row) => {
      if (!grouped[row.category]) {
        grouped[row.category] = { category: row.category, total: 0, count: 0, icon: row.categoryIcon };
      }
      grouped[row.category].total += Number(row.amount);
      grouped[row.category].count += 1;
    });

    const breakdown = Object.values(grouped).sort((a, b) => b.total - a.total);
    const totalAmount = breakdown.reduce((sum, item) => sum + item.total, 0);
    const result = breakdown.map((item) => ({
      ...item,
      percentage: totalAmount > 0 ? parseFloat(((item.total / totalAmount) * 100).toFixed(1)) : 0
    }));

    res.json({ success: true, data: result, total: totalAmount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/analytics/monthly-trend - 6 months trend
router.get('/monthly-trend', async (req, res) => {
  try {
    const months = [];
    const currentDate = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      months.push({ month: date.getMonth() + 1, year: date.getFullYear() });
    }

    const trend = await Promise.all(
      months.map(async ({ month, year }) => {
        const summary = await Transaction.getMonthlySummary(year, month);
        const monthName = new Date(year, month - 1, 1).toLocaleString('default', { month: 'short' });
        return { month: `${monthName} ${year}`, ...summary };
      })
    );

    res.json({ success: true, data: trend });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/analytics/daily-trend - daily spending for current month
router.get('/daily-trend', async (req, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    const startDate = new Date(targetYear, targetMonth - 1, 1).toISOString();
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59).toISOString();

    const { data: rows, error } = await supabase
      .from(Transaction.TABLE)
      .select('date, type, amount')
      .eq('userId', 'default_user')
      .gte('date', startDate)
      .lte('date', endDate);
    if (error) throw error;

    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    const byDay = {};
    (rows || []).forEach((row) => {
      const day = new Date(row.date).getDate();
      if (!byDay[day]) byDay[day] = { income: 0, expense: 0 };
      byDay[day][row.type] += Number(row.amount);
    });

    const result = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const income = byDay[day]?.income || 0;
      const expense = byDay[day]?.expense || 0;
      result.push({ day, income, expense, net: income - expense });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/analytics/top-spending
router.get('/top-spending', async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from(Transaction.TABLE)
      .select('category, amount, date')
      .eq('userId', 'default_user')
      .eq('type', 'expense');
    if (error) throw error;

    const grouped = {};
    (rows || []).forEach((row) => {
      if (!grouped[row.category]) {
        grouped[row.category] = { _id: row.category, total: 0, count: 0, lastTransaction: row.date };
      }
      const g = grouped[row.category];
      g.total += Number(row.amount);
      g.count += 1;
      if (new Date(row.date) > new Date(g.lastTransaction)) g.lastTransaction = row.date;
    });

    const topCategories = Object.values(grouped)
      .map((g) => ({ ...g, avgAmount: g.total / g.count }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    res.json({ success: true, data: topCategories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
