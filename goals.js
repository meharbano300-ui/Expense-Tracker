const express = require('express');
const router = express.Router();
const { supabase } = require('./db');
const Goal = require('./Goal');

router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from(Goal.TABLE)
      .select('*')
      .eq('userId', 'default_user')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data: (data || []).map(Goal.present) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const errors = Goal.validate(req.body);
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(', ') });

    const payload = { ...req.body, userId: 'default_user' };
    const { data, error } = await supabase.from(Goal.TABLE).insert(payload).select().single();
    if (error) throw error;

    res.status(201).json({ success: true, data: Goal.present(data), message: 'Goal created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const errors = Goal.validate(req.body, { partial: true });
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(', ') });

    let { data: goal, error } = await supabase
      .from(Goal.TABLE)
      .update({ ...req.body, updatedAt: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

    // Mark as completed if target reached
    if (goal.currentAmount >= goal.targetAmount && !goal.isCompleted) {
      const { data: updated } = await supabase
        .from(Goal.TABLE)
        .update({ isCompleted: true, completedAt: new Date().toISOString() })
        .eq('id', goal.id)
        .select()
        .single();
      goal = updated || goal;
    }

    res.json({ success: true, data: Goal.present(goal), message: 'Goal updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id/contribute', async (req, res) => {
  try {
    const { amount } = req.body;
    const { data: goal, error: findErr } = await supabase
      .from(Goal.TABLE)
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (findErr) throw findErr;
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

    const newAmount = Math.min(Number(goal.targetAmount), Number(goal.currentAmount) + parseFloat(amount));
    const updates = { currentAmount: newAmount, updatedAt: new Date().toISOString() };
    if (newAmount >= goal.targetAmount) {
      updates.isCompleted = true;
      updates.completedAt = new Date().toISOString();
    }

    const { data: updated, error } = await supabase
      .from(Goal.TABLE)
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) throw error;

    res.json({ success: true, data: Goal.present(updated), message: 'Contribution added successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data: goal, error } = await supabase
      .from(Goal.TABLE)
      .delete()
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, message: 'Goal deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
