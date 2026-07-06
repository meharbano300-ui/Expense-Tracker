// Transaction.js — Supabase (Postgres) version.
// Was a Mongoose model; now a thin helper around the "transactions" table.
// Table/columns are defined in supabase/schema.sql.

const { supabase } = require('./db');

const TABLE = 'transactions';

const PAYMENT_METHODS = ['cash', 'credit_card', 'debit_card', 'bank_transfer', 'mobile_payment', 'other'];

function validate(data, { partial = false } = {}) {
  const errors = [];
  if (!partial || data.title !== undefined) {
    if (!data.title || !String(data.title).trim()) errors.push('Title is required');
    else if (String(data.title).length > 100) errors.push('Title cannot exceed 100 characters');
  }
  if (!partial || data.amount !== undefined) {
    if (data.amount === undefined || data.amount === null || Number(data.amount) <= 0) {
      errors.push('Amount must be greater than 0');
    }
  }
  if (!partial || data.type !== undefined) {
    if (!['income', 'expense'].includes(data.type)) errors.push('Transaction type is required');
  }
  if (!partial || data.category !== undefined) {
    if (!data.category || !String(data.category).trim()) errors.push('Category is required');
  }
  if (data.paymentMethod && !PAYMENT_METHODS.includes(data.paymentMethod)) {
    errors.push('Invalid payment method');
  }
  if (data.description && String(data.description).length > 500) {
    errors.push('Description cannot exceed 500 characters');
  }
  if (data.vat !== undefined && (data.vat < 0 || data.vat > 100)) {
    errors.push('VAT must be between 0 and 100');
  }
  return errors;
}

// Adds Mongo-style `_id` (mirrors `id`) and `amountWithVat` virtual so the
// frontend (which expects these fields) keeps working unchanged.
function present(row) {
  if (!row) return row;
  const amountWithVat =
    row.type === 'expense' && row.vat > 0
      ? parseFloat((row.amount * (1 + row.vat / 100)).toFixed(2))
      : row.amount;
  return { ...row, _id: row.id, amountWithVat };
}

async function getMonthlySummary(year, month, userId = 'default_user') {
  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

  const { data, error } = await supabase
    .from(TABLE)
    .select('type, amount')
    .eq('userId', userId)
    .gte('date', startDate)
    .lte('date', endDate);
  if (error) throw error;

  const summary = { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
  (data || []).forEach((row) => {
    if (row.type === 'income') {
      summary.income += Number(row.amount);
      summary.incomeCount += 1;
    } else {
      summary.expense += Number(row.amount);
      summary.expenseCount += 1;
    }
  });
  summary.balance = summary.income - summary.expense;
  return summary;
}

module.exports = { TABLE, validate, present, getMonthlySummary };
