const express = require('express');
const router = express.Router();
const { supabase } = require('./db');
const Transaction = require('./Transaction');
const Budget = require('./Budget');

// GET /api/transactions - Get all transactions with filters
router.get('/', async (req, res) => {
  try {
    const {
      type, category, startDate, endDate,
      page = 1, limit = 20, sortBy = 'date', sortOrder = 'desc',
      search, paymentMethod
    } = req.query;

    let query = supabase.from(Transaction.TABLE).select('*', { count: 'exact' }).eq('userId', 'default_user');

    if (type) query = query.eq('type', type);
    if (category) query = query.eq('category', category);
    if (paymentMethod) query = query.eq('paymentMethod', paymentMethod);
    if (startDate) query = query.gte('date', new Date(startDate).toISOString());
    if (endDate) query = query.lte('date', new Date(new Date(endDate).setHours(23, 59, 59)).toISOString());
    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,category.ilike.%${search}%`);
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;

    res.json({
      success: true,
      data: (data || []).map(Transaction.present),
      pagination: {
        total: count || 0,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil((count || 0) / limitNum)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/transactions/summary - Get balance summary
router.get('/summary', async (req, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    const summary = await Transaction.getMonthlySummary(targetYear, targetMonth);

    const { data: allTimeRows, error } = await supabase
      .from(Transaction.TABLE)
      .select('type, amount')
      .eq('userId', 'default_user');
    if (error) throw error;

    let totalIncome = 0, totalExpense = 0;
    (allTimeRows || []).forEach((r) => {
      if (r.type === 'income') totalIncome += Number(r.amount);
      else totalExpense += Number(r.amount);
    });

    res.json({
      success: true,
      data: {
        monthly: summary,
        allTime: {
          income: totalIncome,
          expense: totalExpense,
          balance: totalIncome - totalExpense
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/transactions/recent - Get recent transactions
router.get('/recent', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const { data, error } = await supabase
      .from(Transaction.TABLE)
      .select('*')
      .eq('userId', 'default_user')
      .order('date', { ascending: false })
      .limit(parseInt(limit));
    if (error) throw error;
    res.json({ success: true, data: (data || []).map(Transaction.present) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/transactions/:id
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from(Transaction.TABLE)
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: Transaction.present(data) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/transactions - Create transaction
router.post('/', async (req, res) => {
  try {
    const errors = Transaction.validate(req.body);
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(', ') });

    const payload = { ...req.body, userId: 'default_user' };
    const { data, error } = await supabase.from(Transaction.TABLE).insert(payload).select().single();
    if (error) throw error;

    // Update budget spending if it's an expense
    if (data.type === 'expense') {
      const currentDate = new Date(data.date);
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();
      const { data: existingBudget } = await supabase
        .from(Budget.TABLE)
        .select('*')
        .eq('userId', 'default_user')
        .eq('category', data.category)
        .eq('month', month)
        .eq('year', year)
        .maybeSingle();
      if (existingBudget) {
        await supabase
          .from(Budget.TABLE)
          .update({ spent: Number(existingBudget.spent) + Number(data.amount) })
          .eq('id', existingBudget.id);
      }
    }

    res.status(201).json({ success: true, data: Transaction.present(data), message: 'Transaction added successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/transactions/:id - Update transaction
router.put('/:id', async (req, res) => {
  try {
    const { data: old, error: findErr } = await supabase
      .from(Transaction.TABLE)
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (findErr) throw findErr;
    if (!old) return res.status(404).json({ success: false, message: 'Transaction not found' });

    const errors = Transaction.validate(req.body, { partial: true });
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(', ') });

    const { data, error } = await supabase
      .from(Transaction.TABLE)
      .update({ ...req.body, updatedAt: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) throw error;

    res.json({ success: true, data: Transaction.present(data), message: 'Transaction updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from(Transaction.TABLE)
      .delete()
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, message: 'Transaction deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
