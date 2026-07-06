const express = require('express');
const router = express.Router();

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', icon: 'ti-tools-kitchen-2', color: '#e67e22', type: 'expense' },
  { name: 'Transportation', icon: 'ti-car', color: '#3498db', type: 'expense' },
  { name: 'Shopping', icon: 'ti-shopping-bag', color: '#9b59b6', type: 'expense' },
  { name: 'Entertainment', icon: 'ti-device-tv', color: '#e74c3c', type: 'expense' },
  { name: 'Healthcare', icon: 'ti-heart-rate-monitor', color: '#1abc9c', type: 'expense' },
  { name: 'Housing', icon: 'ti-home', color: '#f39c12', type: 'expense' },
  { name: 'Utilities', icon: 'ti-bolt', color: '#2ecc71', type: 'expense' },
  { name: 'Education', icon: 'ti-school', color: '#8e44ad', type: 'expense' },
  { name: 'Travel', icon: 'ti-plane', color: '#16a085', type: 'expense' },
  { name: 'Personal Care', icon: 'ti-heart', color: '#d35400', type: 'expense' },
  { name: 'Bills', icon: 'ti-receipt', color: '#c0392b', type: 'expense' },
  { name: 'Insurance', icon: 'ti-shield', color: '#27ae60', type: 'expense' },
  { name: 'Salary', icon: 'ti-briefcase', color: '#1a6b3c', type: 'income' },
  { name: 'Freelance', icon: 'ti-device-laptop', color: '#27ae60', type: 'income' },
  { name: 'Investment', icon: 'ti-chart-line', color: '#2980b9', type: 'income' },
  { name: 'Business', icon: 'ti-building-store', color: '#8e44ad', type: 'income' },
  { name: 'Gift', icon: 'ti-gift', color: '#e74c3c', type: 'income' },
  { name: 'Other Income', icon: 'ti-plus', color: '#7f8c8d', type: 'income' },
  { name: 'Other', icon: 'ti-dots-circle-horizontal', color: '#95a5a6', type: 'expense' },
];

router.get('/', (req, res) => {
  const { type } = req.query;
  const categories = type 
    ? DEFAULT_CATEGORIES.filter(c => c.type === type)
    : DEFAULT_CATEGORIES;
  res.json({ success: true, data: categories });
});

module.exports = router;
