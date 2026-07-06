// Budget.js — Supabase (Postgres) version.
// Was a Mongoose model; now a thin helper around the "budgets" table.

const { supabase } = require('./db');

const TABLE = 'budgets';

function validate(data, { partial = false } = {}) {
  const errors = [];
  if (!partial || data.category !== undefined) {
    if (!data.category || !String(data.category).trim()) errors.push('Category is required');
  }
  if (!partial || data.limit !== undefined) {
    if (!data.limit || Number(data.limit) < 1) errors.push('Budget limit must be at least 1');
  }
  return errors;
}

// Adds Mongo-style `_id` and the virtual fields the frontend expects.
function present(row) {
  if (!row) return row;
  const usagePercent =
    row.limit === 0 ? 0 : Math.min(100, parseFloat(((row.spent / row.limit) * 100).toFixed(1)));
  const remaining = Math.max(0, row.limit - row.spent);
  const isOverBudget = row.spent > row.limit;
  return { ...row, _id: row.id, usagePercent, remaining, isOverBudget };
}

module.exports = { TABLE, validate, present };
