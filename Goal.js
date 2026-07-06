// Goal.js — Supabase (Postgres) version.
// Was a Mongoose model; now a thin helper around the "goals" table.

const { supabase } = require('./db');

const TABLE = 'goals';

function validate(data, { partial = false } = {}) {
  const errors = [];
  if (!partial || data.title !== undefined) {
    if (!data.title || !String(data.title).trim()) errors.push('Goal title is required');
    else if (String(data.title).length > 100) errors.push('Title cannot exceed 100 characters');
  }
  if (!partial || data.targetAmount !== undefined) {
    if (!data.targetAmount || Number(data.targetAmount) < 1) errors.push('Target amount must be at least 1');
  }
  if (!partial || data.deadline !== undefined) {
    if (!data.deadline) errors.push('Deadline is required');
  }
  return errors;
}

// Adds Mongo-style `_id` and the virtual fields the frontend expects.
function present(row) {
  if (!row) return row;
  const progressPercent =
    row.targetAmount > 0
      ? Math.min(100, parseFloat(((row.currentAmount / row.targetAmount) * 100).toFixed(1)))
      : 0;
  const remainingAmount = Math.max(0, row.targetAmount - row.currentAmount);
  const today = new Date();
  const diff = new Date(row.deadline) - today;
  const daysLeft = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  return { ...row, _id: row.id, progressPercent, remainingAmount, daysLeft };
}

module.exports = { TABLE, validate, present };
