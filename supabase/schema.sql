-- ExpenseTrack — Supabase (Postgres) schema
-- Run this ONCE in your Supabase project's SQL Editor (Dashboard → SQL Editor → New query → Run).
-- This replaces the old MongoDB collections (Transaction, Goal, Budget) with
-- equivalent Postgres tables. Column names are kept in camelCase (quoted) on
-- purpose so the API keeps returning the exact same field names the
-- frontend already expects (categoryIcon, paymentMethod, isRecurring, etc.)
-- — no frontend changes needed.

create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- TRANSACTIONS
-- ─────────────────────────────────────────────────────────────
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  type text not null check (type in ('income','expense')),
  category text not null,
  "categoryIcon" text default 'ti-cash',
  "paymentMethod" text default 'cash'
    check ("paymentMethod" in ('cash','credit_card','debit_card','bank_transfer','mobile_payment','other')),
  description text,
  date timestamptz not null default now(),
  tags text[] default '{}',
  location jsonb,
  receipt text,
  "isRecurring" boolean default false,
  "recurringFrequency" text,
  vat numeric default 0 check (vat >= 0 and vat <= 100),
  "userId" text default 'default_user',
  "createdAt" timestamptz default now(),
  "updatedAt" timestamptz default now()
);

create index if not exists idx_tx_date on transactions (date desc);
create index if not exists idx_tx_type_date on transactions (type, date desc);
create index if not exists idx_tx_category on transactions (category);
create index if not exists idx_tx_user_date on transactions ("userId", date desc);

-- ─────────────────────────────────────────────────────────────
-- GOALS
-- ─────────────────────────────────────────────────────────────
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  "targetAmount" numeric(12,2) not null check ("targetAmount" > 0),
  "currentAmount" numeric(12,2) default 0,
  deadline timestamptz not null,
  category text default 'General',
  icon text default 'ti-target',
  color text default '#1a6b3c',
  "contributionType" text default 'monthly',
  "contributionAmount" numeric default 0,
  "isCompleted" boolean default false,
  "completedAt" timestamptz,
  notes text,
  "userId" text default 'default_user',
  "createdAt" timestamptz default now(),
  "updatedAt" timestamptz default now()
);

create index if not exists idx_goals_user on goals ("userId", "createdAt" desc);

-- ─────────────────────────────────────────────────────────────
-- BUDGETS
-- ─────────────────────────────────────────────────────────────
create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  "limit" numeric(12,2) not null check ("limit" >= 1),
  spent numeric default 0,
  period text default 'monthly',
  month int,
  year int,
  color text default '#1a6b3c',
  icon text default 'ti-wallet',
  "alertAt" int default 80,
  "userId" text default 'default_user',
  "createdAt" timestamptz default now(),
  "updatedAt" timestamptz default now(),
  unique ("userId", category, month, year)
);

create index if not exists idx_budgets_user on budgets ("userId", month, year);

-- Note: Row Level Security is left disabled here (same trust model as the
-- old MongoDB setup — the backend uses the service_role key which bypasses
-- RLS anyway). Do not expose SUPABASE_SERVICE_ROLE_KEY to the frontend.
