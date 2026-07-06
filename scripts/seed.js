const dotenv = require('dotenv');
dotenv.config();

const { supabase } = require('../db');
const Transaction = require('../Transaction');
const Goal = require('../Goal');
const Budget = require('../Budget');

const sampleTransactions = [
  { title: 'Monthly Salary', amount: 5000, type: 'income', category: 'Salary', categoryIcon: 'ti-briefcase', paymentMethod: 'bank_transfer', date: new Date() },
  { title: 'Grocery Shopping', amount: 120, type: 'expense', category: 'Food & Dining', categoryIcon: 'ti-tools-kitchen-2', paymentMethod: 'debit_card', vat: 5, date: new Date() },
  { title: 'Uber Ride', amount: 18, type: 'expense', category: 'Transportation', categoryIcon: 'ti-car', paymentMethod: 'mobile_payment', vat: 8, date: new Date(Date.now() - 86400000) },
  { title: 'Netflix Subscription', amount: 15, type: 'expense', category: 'Entertainment', categoryIcon: 'ti-device-tv', paymentMethod: 'credit_card', isRecurring: true, recurringFrequency: 'monthly', date: new Date(Date.now() - 172800000) },
  { title: 'Freelance Project', amount: 800, type: 'income', category: 'Freelance', categoryIcon: 'ti-device-laptop', paymentMethod: 'bank_transfer', date: new Date(Date.now() - 259200000) },
  { title: 'Electricity Bill', amount: 75, type: 'expense', category: 'Utilities', categoryIcon: 'ti-bolt', paymentMethod: 'bank_transfer', isRecurring: true, recurringFrequency: 'monthly', date: new Date(Date.now() - 345600000) },
  { title: 'Restaurant Dinner', amount: 65, type: 'expense', category: 'Food & Dining', categoryIcon: 'ti-tools-kitchen-2', paymentMethod: 'credit_card', vat: 12, date: new Date(Date.now() - 432000000) },
  { title: 'Flight Tickets', amount: 320, type: 'expense', category: 'Travel', categoryIcon: 'ti-plane', paymentMethod: 'credit_card', date: new Date(Date.now() - 518400000) },
  { title: 'Investment Return', amount: 250, type: 'income', category: 'Investment', categoryIcon: 'ti-chart-line', paymentMethod: 'bank_transfer', date: new Date(Date.now() - 604800000) },
  { title: 'Shopping - Clothes', amount: 200, type: 'expense', category: 'Shopping', categoryIcon: 'ti-shopping-bag', paymentMethod: 'credit_card', vat: 5, date: new Date(Date.now() - 691200000) },
];

const sampleGoals = [
  { title: 'Emergency Fund', targetAmount: 10000, currentAmount: 4500, deadline: new Date(Date.now() + 180 * 86400000), icon: 'ti-piggy-bank', color: '#1a6b3c', contributionType: 'monthly', contributionAmount: 500 },
  { title: 'New Laptop', targetAmount: 1800, currentAmount: 1200, deadline: new Date(Date.now() + 60 * 86400000), icon: 'ti-device-laptop', color: '#2980b9', contributionType: 'monthly', contributionAmount: 300 },
  { title: 'Vacation Trip', targetAmount: 3000, currentAmount: 800, deadline: new Date(Date.now() + 120 * 86400000), icon: 'ti-plane', color: '#8e44ad', contributionType: 'monthly', contributionAmount: 200 },
];

const sampleBudgets = [
  { category: 'Food & Dining', limit: 500, icon: 'ti-tools-kitchen-2', color: '#e67e22', month: new Date().getMonth() + 1, year: new Date().getFullYear() },
  { category: 'Transportation', limit: 200, icon: 'ti-car', color: '#3498db', month: new Date().getMonth() + 1, year: new Date().getFullYear() },
  { category: 'Entertainment', limit: 150, icon: 'ti-device-tv', color: '#e74c3c', month: new Date().getMonth() + 1, year: new Date().getFullYear() },
  { category: 'Shopping', limit: 300, icon: 'ti-shopping-bag', color: '#9b59b6', month: new Date().getMonth() + 1, year: new Date().getFullYear() },
];

async function seed() {
  try {
    console.log('🗑️  Clearing existing data...');
    await supabase.from(Transaction.TABLE).delete().eq('userId', 'default_user');
    await supabase.from(Goal.TABLE).delete().eq('userId', 'default_user');
    await supabase.from(Budget.TABLE).delete().eq('userId', 'default_user');
    console.log('🗑️  Cleared existing data');

    const txDocs = sampleTransactions.map((t) => ({ ...t, userId: 'default_user' }));
    const goalDocs = sampleGoals.map((g) => ({ ...g, userId: 'default_user' }));
    const budgetDocs = sampleBudgets.map((b) => ({ ...b, userId: 'default_user' }));

    const { error: txErr } = await supabase.from(Transaction.TABLE).insert(txDocs);
    if (txErr) throw txErr;
    const { error: goalErr } = await supabase.from(Goal.TABLE).insert(goalDocs);
    if (goalErr) throw goalErr;
    const { error: budgetErr } = await supabase.from(Budget.TABLE).insert(budgetDocs);
    if (budgetErr) throw budgetErr;

    console.log(`✅ Seeded ${txDocs.length} transactions`);
    console.log(`✅ Seeded ${goalDocs.length} goals`);
    console.log(`✅ Seeded ${budgetDocs.length} budgets`);
    console.log('🎉 Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error.message);
    process.exit(1);
  }
}

seed();
