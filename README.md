# 💚 ExpenseTrack — Smart Finance Manager

> Full-stack expense tracker with React frontend, Express backend, and MongoDB storage.
> Dark green UI inspired by premium finance & coffee apps.

---

## 🗂️ Project Structure

```
expense-tracker/
├── backend/                  ← Express.js API Server
│   ├── models/
│   │   ├── Transaction.js    ← Income/Expense model
│   │   ├── Goal.js           ← Savings goals model
│   │   └── Budget.js         ← Budget limits model
│   ├── routes/
│   │   ├── transactions.js   ← CRUD + summary endpoints
│   │   ├── goals.js          ← Goals + contributions
│   │   ├── budgets.js        ← Budget tracking
│   │   ├── analytics.js      ← Charts & analytics data
│   │   └── categories.js     ← Category list
│   ├── scripts/
│   │   └── seed.js           ← Sample data seeder
│   ├── server.js             ← Entry point
│   ├── .env.example          ← Environment variables template
│   └── package.json
│
├── frontend/                 ← React + Vite
│   ├── src/
│   │   ├── App.jsx           ← Full application (all pages)
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
└── package.json              ← Root: run both servers together
```

---

## 🍃 MongoDB Setup (Step-by-Step)

### Option A: Local MongoDB (Free)

**1. Install MongoDB Community Edition**
```bash
# macOS (Homebrew)
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0

# Ubuntu/Debian
sudo apt-get install -y mongodb
sudo systemctl start mongod
sudo systemctl enable mongod

# Windows — download from:
# https://www.mongodb.com/try/download/community
```

**2. Verify MongoDB is running**
```bash
mongosh
# Should open the MongoDB shell. Type 'exit' to quit.
```

**3. Your connection string:**
```
mongodb://localhost:27017/expense_tracker
```

---

### Option B: MongoDB Atlas (Cloud - Free Tier)

**1.** Go to https://www.mongodb.com/atlas/database  
**2.** Create a free account → Create a free M0 cluster  
**3.** In "Database Access" → Add a user with read/write privileges  
**4.** In "Network Access" → Add IP address `0.0.0.0/0` (or your IP)  
**5.** Click "Connect" → "Connect your application"  
**6.** Copy the connection string — it looks like:
```
mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/expense_tracker
```

---

## 🗄️ MongoDB Database Structure

### Database Name: `expense_tracker`

### Collections Created Automatically:

#### `transactions`
```javascript
{
  _id: ObjectId,                    // Auto-generated
  title: String,                    // "Grocery Shopping"
  amount: Number,                   // 120.50
  type: "income" | "expense",       // Transaction type
  category: String,                 // "Food & Dining"
  categoryIcon: String,             // Icon class
  paymentMethod: String,            // "credit_card", "cash", etc.
  description: String,              // Optional notes
  date: Date,                       // Transaction date
  tags: [String],                   // Optional tags
  location: { name, lat, lng },     // Optional location
  vat: Number,                      // VAT percentage (0-100)
  isRecurring: Boolean,             // Recurring transaction?
  recurringFrequency: String,       // "daily"|"weekly"|"monthly"|"yearly"
  userId: String,                   // For multi-user support
  createdAt: Date,                  // Auto-added by Mongoose
  updatedAt: Date                   // Auto-added by Mongoose
}
```

#### `goals`
```javascript
{
  _id: ObjectId,
  title: String,                    // "New Laptop"
  targetAmount: Number,             // 1800
  currentAmount: Number,            // 1200 (saved so far)
  deadline: Date,                   // Target completion date
  category: String,
  icon: String,                     // Emoji icon "💻"
  color: String,                    // "#2980b9"
  contributionType: String,         // "monthly"
  contributionAmount: Number,       // Suggested contribution
  isCompleted: Boolean,
  completedAt: Date,
  notes: String,
  userId: String,
  createdAt: Date,
  updatedAt: Date
}
```

#### `budgets`
```javascript
{
  _id: ObjectId,
  category: String,                 // "Food & Dining"
  limit: Number,                    // 500 (monthly limit)
  spent: Number,                    // Auto-calculated from transactions
  period: "weekly"|"monthly"|"yearly",
  month: Number,                    // 1-12
  year: Number,                     // 2024
  color: String,
  icon: String,
  alertAt: Number,                  // Alert when X% used (default 80)
  userId: String,
  createdAt: Date,
  updatedAt: Date
}
```

### MongoDB Indexes (Auto-created)
```javascript
// transactions collection
db.transactions.createIndex({ date: -1 })
db.transactions.createIndex({ type: 1, date: -1 })
db.transactions.createIndex({ category: 1 })
db.transactions.createIndex({ userId: 1, date: -1 })
```

### Useful MongoDB Shell Commands
```javascript
// Connect to database
use expense_tracker

// View all transactions
db.transactions.find().pretty()

// View expenses only
db.transactions.find({ type: "expense" }).sort({ date: -1 })

// View income totals by category
db.transactions.aggregate([
  { $match: { type: "income" } },
  { $group: { _id: "$category", total: { $sum: "$amount" } } },
  { $sort: { total: -1 } }
])

// Monthly spending summary
db.transactions.aggregate([
  {
    $group: {
      _id: { month: { $month: "$date" }, year: { $year: "$date" }, type: "$type" },
      total: { $sum: "$amount" }
    }
  },
  { $sort: { "_id.year": -1, "_id.month": -1 } }
])

// Delete all data (reset)
db.transactions.deleteMany({})
db.goals.deleteMany({})
db.budgets.deleteMany({})
```

---

## 🚀 Installation & Running

### Step 1: Clone and install dependencies
```bash
# From the expense-tracker/ root folder:
npm install        # installs concurrently

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Step 2: Configure environment
```bash
# In backend folder, create .env from template:
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI
```

### Step 3: Seed sample data (optional)
```bash
cd backend
npm run seed
# This adds sample transactions, goals, and budgets
```

### Step 4: Start both servers
```bash
# From root folder (runs both simultaneously):
npm run dev

# Or run separately:
npm run dev:backend   # Backend on http://localhost:5000
npm run dev:frontend  # Frontend on http://localhost:3000
```

### Step 5: Open the app
```
Frontend: http://localhost:3000
API:      http://localhost:5000/api
Health:   http://localhost:5000/api/health
```

---

## 📡 API Endpoints

### Transactions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | Get all (supports filters: type, category, startDate, endDate, search, page, limit) |
| GET | `/api/transactions/summary` | Monthly & all-time balance summary |
| GET | `/api/transactions/recent` | Last N transactions |
| GET | `/api/transactions/:id` | Get single transaction |
| POST | `/api/transactions` | Create transaction |
| PUT | `/api/transactions/:id` | Update transaction |
| DELETE | `/api/transactions/:id` | Delete transaction |

### Goals
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/goals` | All savings goals |
| POST | `/api/goals` | Create goal |
| PUT | `/api/goals/:id` | Update goal |
| PUT | `/api/goals/:id/contribute` | Add money to goal |
| DELETE | `/api/goals/:id` | Delete goal |

### Budgets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/budgets?month=1&year=2024` | Get budgets (auto-syncs spent from transactions) |
| POST | `/api/budgets` | Create budget |
| PUT | `/api/budgets/:id` | Update budget |
| DELETE | `/api/budgets/:id` | Delete budget |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/category-breakdown` | Expenses by category |
| GET | `/api/analytics/monthly-trend` | 6-month income vs expense trend |
| GET | `/api/analytics/daily-trend` | Daily spending for a month |
| GET | `/api/analytics/top-spending` | Top 5 spending categories |

---

## 🎨 Features

### Dashboard
- Total balance (all-time)
- Monthly income/expense summary
- Interactive world map (geographic spending visualization)
- Recent transactions
- Quick stats (avg/day, savings, transaction count)

### Transactions
- Add income & expenses with full details
- VAT tracking per transaction
- Payment method tracking (cash, card, bank, mobile)
- Recurring transactions support
- Search, filter by type/category
- Edit & delete

### Analytics
- 6-month bar chart (income vs expense)
- Category donut chart with percentages
- Top spending categories
- Summary statistics

### Goals
- Visual progress bars
- Quick contribute buttons ($50/$100/$200 or custom)
- Auto-completion detection
- Days remaining countdown
- Custom icons (10 emojis to choose from)

### Budgets
- Monthly spending limits by category
- Auto-synced with actual transactions
- Over-budget alerts
- Progress visualization

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite |
| Styling | Pure CSS-in-JS (no external UI lib) |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose ODM |
| API | RESTful JSON API |
| Dev Tools | Nodemon, Concurrently |

---

## 🔮 Extending the App

### Add Authentication (JWT)
```bash
cd backend
npm install jsonwebtoken bcryptjs
# Create models/User.js and middleware/auth.js
```

### Add Push Notifications
```bash
cd backend
npm install node-cron
# Create a cron job to alert when budget is at 80%
```

### Deploy to Production
```bash
# Backend: Railway, Render, or Heroku
# Frontend: Vercel or Netlify
# Database: MongoDB Atlas (free M0 cluster)
```

---

Built with 💚 — ExpenseTrack
