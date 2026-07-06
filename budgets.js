const express = require('express');
const router = express.Router();
const { supabase } = require('./db');
const Budget = require('./Budget');
const Transaction = require('./Transaction');

router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    const { data: budgets, error } = await supabase
      .from(Budget.TABLE)
      .select('*')
      .eq('userId', 'default_user')
      .eq('month', targetMonth)
      .eq('year', targetYear);
    if (error) throw error;

    // Recalculate spent for each budget from actual transactions
    const startDate = new Date(targetYear, targetMonth - 1, 1).toISOString();
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59).toISOString();

    const { data: expenseRows, error: txError } = await supabase
      .from(Transaction.TABLE)
      .select('category, amount')
      .eq('userId', 'default_user')
      .eq('type', 'expense')
      .gte('date', startDate)
      .lte('date', endDate);
    if (txError) throw txError;

    const spentMap = {};
    (expenseRows || []).forEach((row) => {
      spentMap[row.category] = (spentMap[row.category] || 0) + Number(row.amount);
    });

    const updatedBudgets = await Promise.all(
      (budgets || []).map(async (budget) => {
        const spent = spentMap[budget.category] || 0;
        if (spent !== Number(budget.spent)) {
          const { data: updated } = await supabase
            .from(Budget.TABLE)
            .update({ spent })
            .eq('id', budget.id)
            .select()
            .single();
          return updated || { ...budget, spent };
        }
        return budget;
      })
    );

    res.json({ success: true, data: updatedBudgets.map(Budget.present) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const currentDate = new Date();
    const data = {
      ...req.body,
      userId: 'default_user',
      month: req.body.month || currentDate.getMonth() + 1,
      year: req.body.year || currentDate.getFullYear()
    };

    const errors = Budget.validate(data);
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(', ') });

    const { data: existing } = await supabase
      .from(Budget.TABLE)
      .select('id')
      .eq('userId', 'default_user')
      .eq('category', data.category)
      .eq('month', data.month)
      .eq('year', data.year)
      .maybeSingle();

    if (existing) {
      return res.status(400).json({ success: false, message: 'Budget for this category already exists for this month' });
    }

    const { data: budget, error } = await supabase.from(Budget.TABLE).insert(data).select().single();
    if (error) throw error;

    res.status(201).json({ success: true, data: Budget.present(budget), message: 'Budget created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const errors = Budget.validate(req.body, { partial: true });
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(', ') });

    const { data: budget, error } = await supabase
      .from(Budget.TABLE)
      .update({ ...req.body, updatedAt: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found' });
    res.json({ success: true, data: Budget.present(budget), message: 'Budget updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data: budget, error } = await supabase
      .from(Budget.TABLE)
      .delete()
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found' });
    res.json({ success: true, message: 'Budget deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
