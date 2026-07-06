import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import {
  Home, Receipt, BarChart3, Target, Wallet, Map as MapIcon, Sparkles, BookOpen,
  Plus, Search, Filter, Edit3, Trash2, X, Check, ArrowUp, ArrowDown, ArrowRight,
  TrendingUp, TrendingDown, DollarSign, PiggyBank, Calendar, CreditCard,
  Banknote, Smartphone, Building2, Gift, Briefcase, Plane, Heart, Car, ShoppingBag,
  Utensils, Tv, Stethoscope, Zap, GraduationCap, Sparkle, FileText,
  Bell, ChevronRight, MoreHorizontal, Activity, Award, Flame, Crown,
  AlertTriangle, CheckCircle2, Info, RefreshCw, Download, Eye, EyeOff,
  Coffee, Bus, Music, Lightbulb, Globe, Loader2, ArrowUpRight, ArrowDownRight,
  Settings, User, LogOut, Menu, Wifi, WifiOff, Sun, Star, Trophy,
} from "lucide-react";
import {
  Balloons, SparkleField, CurrencyWidget, AnomalyCard, RecurringCard,
  SmartSuggestionStrip, ReceiptScannerButton, suggestCategory,
} from "./extras.jsx";

// ─────────────────────────────────────────────────────────────────────────────
// CONFIG — backend endpoint
// In local dev (vite dev server) the backend runs separately on port 5000.
// In production (Vercel) the backend is served from the SAME domain
// (vercel.json routes /api/* to server.js), so we use a relative "/api"
// path there instead — this makes the live site work automatically.
// ─────────────────────────────────────────────────────────────────────────────
const API = import.meta.env.DEV ? "http://localhost:5000/api" : "/api";

// ─────────────────────────────────────────────────────────────────────────────
// CATEGORIES — same names backend expects, mapped to Lucide icons & vivid colors
// ─────────────────────────────────────────────────────────────────────────────
const CATEGORIES = [
  { name: "Food & Dining",   Icon: Utensils,      color: "#f97316", grad: "linear-gradient(135deg,#fb923c,#ea580c)" },
  { name: "Transportation",  Icon: Car,           color: "#3b82f6", grad: "linear-gradient(135deg,#60a5fa,#2563eb)" },
  { name: "Shopping",        Icon: ShoppingBag,   color: "#a855f7", grad: "linear-gradient(135deg,#c084fc,#9333ea)" },
  { name: "Entertainment",   Icon: Tv,            color: "#ef4444", grad: "linear-gradient(135deg,#f87171,#dc2626)" },
  { name: "Healthcare",      Icon: Stethoscope,   color: "#14b8a6", grad: "linear-gradient(135deg,#2dd4bf,#0d9488)" },
  { name: "Housing",         Icon: Home,          color: "#f59e0b", grad: "linear-gradient(135deg,#fbbf24,#d97706)" },
  { name: "Utilities",       Icon: Zap,           color: "#22c55e", grad: "linear-gradient(135deg,#4ade80,#16a34a)" },
  { name: "Education",       Icon: GraduationCap, color: "#8b5cf6", grad: "linear-gradient(135deg,#a78bfa,#7c3aed)" },
  { name: "Travel",          Icon: Plane,         color: "#06b6d4", grad: "linear-gradient(135deg,#22d3ee,#0891b2)" },
  { name: "Personal Care",   Icon: Heart,         color: "#ec4899", grad: "linear-gradient(135deg,#f472b6,#db2777)" },
  { name: "Bills",           Icon: FileText,      color: "#b91c1c", grad: "linear-gradient(135deg,#ef4444,#991b1b)" },
  { name: "Salary",          Icon: Briefcase,     color: "#059669", grad: "linear-gradient(135deg,#10b981,#047857)" },
  { name: "Freelance",       Icon: Sparkles,      color: "#10b981", grad: "linear-gradient(135deg,#34d399,#059669)" },
  { name: "Investment",      Icon: TrendingUp,    color: "#2563eb", grad: "linear-gradient(135deg,#3b82f6,#1d4ed8)" },
  { name: "Business",        Icon: Building2,     color: "#0ea5e9", grad: "linear-gradient(135deg,#38bdf8,#0284c7)" },
  { name: "Gift",            Icon: Gift,          color: "#e11d48", grad: "linear-gradient(135deg,#fb7185,#be123c)" },
  { name: "Other Income",    Icon: Banknote,      color: "#65a30d", grad: "linear-gradient(135deg,#84cc16,#4d7c0f)" },
  { name: "Other",           Icon: MoreHorizontal,color: "#64748b", grad: "linear-gradient(135deg,#94a3b8,#475569)" },
];

const getCat = (name) => CATEGORIES.find((c) => c.name === name) || CATEGORIES[CATEGORIES.length - 1];

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", Icon: Banknote },
  { value: "credit_card", label: "Credit Card", Icon: CreditCard },
  { value: "debit_card", label: "Debit Card", Icon: CreditCard },
  { value: "bank_transfer", label: "Bank Transfer", Icon: Building2 },
  { value: "mobile_payment", label: "Mobile Payment", Icon: Smartphone },
  { value: "other", label: "Other", Icon: MoreHorizontal },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const fmtCurrency = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n || 0);

const fmtCompact = (n) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n || 0);

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

const timeAgo = (d) => {
  const diff = Date.now() - new Date(d).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) {
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "Just now";
    return `${hours}h ago`;
  }
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return fmtDate(d);
};

async function apiCall(path, options = {}) {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: "Connection error. Start backend on port 5000." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Atoms
// ─────────────────────────────────────────────────────────────────────────────
function CategoryBadge({ category, size = 44 }) {
  const cat = getCat(category);
  const I = cat.Icon;
  return (
    <div className="tx-ico" style={{ background: cat.grad, width: size, height: size, borderRadius: size * 0.32 }}>
      <I size={size * 0.45} />
    </div>
  );
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn icon-only" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3200);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  if (!toast) return null;
  const Icon = toast.type === "success" ? CheckCircle2 : toast.type === "error" ? AlertTriangle : Info;
  return (
    <div className={`toast ${toast.type}`}>
      <Icon size={18} /> {toast.message}
    </div>
  );
}

function Field({ label, children, required }) {
  return (
    <div className="field">
      <label>
        {label}
        {required && <span style={{ color: "var(--brand-rose)" }}> *</span>}
      </label>
      {children}
    </div>
  );
}

function ProgressBar({ value, max, color, height = 8 }) {
  const pct = Math.min(100, ((value || 0) / Math.max(max, 1)) * 100);
  const dangerColor = pct > 90 ? "var(--grad-rose)" : pct > 70 ? "var(--grad-amber)" : color || "var(--grad-hero)";
  return (
    <div className="bar" style={{ height }}>
      <div className="fill" style={{ width: `${pct}%`, background: dangerColor }} />
    </div>
  );
}

function DonutChart({ segments, size = 160, centerValue, centerLabel }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let cum = 0;
  const r = size * 0.38, cx = size / 2, cy = size / 2, sw = size * 0.14;
  return (
    <div className="donut-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1eef9" strokeWidth={sw} />
        {segments.map((seg, i) => {
          const pct = seg.value / total;
          const dash = pct * 2 * Math.PI * r;
          const offset = -cum * 2 * Math.PI * r;
          cum += pct;
          return (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.color} strokeWidth={sw} strokeLinecap="round"
              strokeDasharray={`${dash} ${2 * Math.PI * r}`}
              strokeDashoffset={offset - (2 * Math.PI * r * 0.25)}
              style={{ transition: "stroke-dasharray 1s cubic-bezier(0.16,1,0.3,1)" }}
              transform={`rotate(-90 ${cx} ${cy})`} />
          );
        })}
      </svg>
      <div className="donut-center">
        <div className="v">{centerValue}</div>
        <div className="l">{centerLabel}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Transaction Form
// ─────────────────────────────────────────────────────────────────────────────
function TransactionForm({ onSave, onClose, editData, onToast }) {
  const [form, setForm] = useState({
    title: editData?.title || "",
    amount: editData?.amount || "",
    type: editData?.type || "expense",
    category: editData?.category || "Food & Dining",
    paymentMethod: editData?.paymentMethod || "cash",
    description: editData?.description || "",
    date: editData?.date ? editData.date.split("T")[0] : new Date().toISOString().split("T")[0],
    vat: editData?.vat || 0,
    isRecurring: editData?.isRecurring || false,
    recurringFrequency: editData?.recurringFrequency || "monthly",
  });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const incomeCats = ["Salary", "Freelance", "Investment", "Business", "Gift", "Other Income"];
  const expenseCats = CATEGORIES.filter((c) => !incomeCats.includes(c.name)).map((c) => c.name);
  const cats = form.type === "income" ? incomeCats : expenseCats;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.amount) {
      onToast?.("Title and amount are required", "error");
      return;
    }
    setLoading(true);
    const payload = { ...form, amount: parseFloat(form.amount), vat: parseFloat(form.vat) || 0 };
    const result = editData?._id
      ? await apiCall(`/transactions/${editData._id}`, { method: "PUT", body: payload })
      : await apiCall("/transactions", { method: "POST", body: payload });
    setLoading(false);
    if (result.success) onSave(result.data);
    else onToast?.(result.message || "Failed to save", "error");
  };

  return (
    <form onSubmit={submit}>
      {/* Type Toggle */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
        {[
          { v: "expense", label: "Expense", Icon: ArrowDownRight, grad: "var(--grad-rose)" },
          { v: "income", label: "Income", Icon: ArrowUpRight, grad: "var(--grad-emerald)" },
        ].map(({ v, label, Icon, grad }) => (
          <button key={v} type="button"
            onClick={() => setForm((f) => ({ ...f, type: v, category: v === "income" ? "Salary" : "Food & Dining" }))}
            style={{
              padding: "14px", borderRadius: "var(--r-md)", border: "1.5px solid var(--border)",
              background: form.type === v ? grad : "var(--bg-soft)",
              color: form.type === v ? "#fff" : "var(--muted)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              fontWeight: 700, fontSize: 14, transition: "all 0.25s",
              boxShadow: form.type === v ? "var(--shadow-md)" : "none",
            }}>
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>

      <Field label="Title" required>
        <input value={form.title} onChange={set("title")} placeholder="e.g. Coffee at Blue Bottle" />
      </Field>
      <Field label="Amount (USD)" required>
        <input type="number" step="0.01" min="0.01" value={form.amount} onChange={set("amount")} placeholder="0.00" />
      </Field>

      <div className="field-row">
        <Field label="Category">
          <select value={form.category} onChange={set("category")}>
            {cats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Payment">
          <select value={form.paymentMethod} onChange={set("paymentMethod")}>
            {PAYMENT_METHODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </Field>
      </div>

      <div className="field-row">
        <Field label="Date" required>
          <input type="date" value={form.date} onChange={set("date")} />
        </Field>
        {form.type === "expense" && (
          <Field label="VAT %">
            <input type="number" min="0" value={form.vat} onChange={set("vat")} placeholder="0" />
          </Field>
        )}
      </div>

      <Field label="Notes (optional)">
        <textarea rows={2} value={form.description} onChange={set("description")} placeholder="Add a note…" />
      </Field>

      <label className="check" style={{ marginBottom: 14 }}>
        <input type="checkbox" checked={form.isRecurring}
          onChange={(e) => setForm((f) => ({ ...f, isRecurring: e.target.checked }))} />
        <span style={{ fontSize: 13 }}>This is a recurring transaction</span>
      </label>

      {form.isRecurring && (
        <Field label="Frequency">
          <select value={form.recurringFrequency} onChange={set("recurringFrequency")}>
            {["daily", "weekly", "monthly", "yearly"].map((f) => (
              <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
            ))}
          </select>
        </Field>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
        <button type="submit" className={`btn ${form.type === "income" ? "success" : "primary"}`}
          style={{ flex: 2 }} disabled={loading}>
          {loading ? <Loader2 size={16} className="spin" /> : (editData ? <Check size={16} /> : <Plus size={16} />)}
          {loading ? "Saving…" : editData ? "Update" : "Add Transaction"}
        </button>
      </div>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard
// ─────────────────────────────────────────────────────────────────────────────
function Dashboard({ transactions, summary, onAdd, setPage, tip }) {
  const totalBalance = summary?.allTime?.balance || 0;
  const monthlyIncome = summary?.monthly?.income || 0;
  const monthlyExpense = summary?.monthly?.expense || 0;
  const monthlySaved = monthlyIncome - monthlyExpense;
  const savingsRate = monthlyIncome > 0 ? (monthlySaved / monthlyIncome) * 100 : 0;

  const [hideBalance, setHideBalance] = useState(false);

  const recent = transactions.slice(0, 5);

  const categoryTotals = useMemo(() => {
    const map = {};
    transactions.filter((t) => t.type === "expense").forEach((t) => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [transactions]);
  const totalCatSpend = categoryTotals.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="fade-in">
      {/* HERO */}
      <div className="hero">
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="hero-label">Total Balance</span>
          <button className="btn icon-only" style={{ background: "rgba(255,255,255,0.15)", color: "#fff" }}
            onClick={() => setHideBalance((x) => !x)}>
            {hideBalance ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <div className="hero-amount">
          {hideBalance ? "••••••" : fmtCurrency(totalBalance)}
        </div>
        <div className="hero-row">
          <div className="hero-stat income">
            <div className="lbl">Income · This Month</div>
            <div className="val"><ArrowUpRight size={16} /> {fmtCurrency(monthlyIncome)}</div>
          </div>
          <div className="hero-stat expense">
            <div className="lbl">Expense · This Month</div>
            <div className="val"><ArrowDownRight size={16} /> {fmtCurrency(monthlyExpense)}</div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-grid stagger">
        <Kpi label="Saved this month" value={fmtCurrency(monthlySaved)}
          delta={`${savingsRate.toFixed(0)}% savings rate`} icon={PiggyBank}
          grad="var(--grad-emerald)" trendUp={monthlySaved >= 0} />
        <Kpi label="Transactions" value={transactions.length}
          delta="All time activity" icon={Activity} grad="var(--grad-hero)" />
        <Kpi label="Avg / day"
          value={fmtCurrency(monthlyExpense / 30)} delta="Last 30 days" icon={Calendar}
          grad="var(--grad-amber)" />
        <Kpi label="Top Category"
          value={categoryTotals[0]?.[0]?.split(" ")[0] || "—"}
          delta={categoryTotals[0] ? fmtCurrency(categoryTotals[0][1]) : "No data"}
          icon={Crown} grad="var(--grad-sky)" />
      </div>

      {/* Smart insight ticker (real, derived from transactions) */}
      <SmartSuggestionStrip transactions={transactions} />

      {/* Live multi-currency conversion */}
      <CurrencyWidget summary={summary} />

    

     

      <div className="grid-2 ">
        {/* Recent */}
        <div className="card hover-lift ">
          <div className="card-head">
            <h3><Receipt size={16} /> Recent Activity</h3>
            <button className="btn ghost sm" onClick={() => setPage("transactions")}>
              View all <ChevronRight size={14} />
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="empty">
              <div className="empty-art"><Receipt size={36} /></div>
              <p>No transactions yet. Tap + to add your first one.</p>
              <button className="btn primary" style={{ marginTop: 12 }} onClick={onAdd}>
                <Plus size={16} /> Add Transaction
              </button>
            </div>
          ) : (
            <div className="stagger">
              {recent.map((t) => (
                <div key={t._id} className="tx-row">
                  <CategoryBadge category={t.category} />
                  <div className="tx-meta">
                    <div className="t">{t.title}</div>
                    <div className="s">
                      <span>{t.category}</span>·<span>{timeAgo(t.date)}</span>
                    </div>
                  </div>
                  <span className={`tx-amount ${t.type}`}>
                    {t.type === "income" ? "+" : "−"}{fmtCurrency(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top categories donut */}
        <div className="card hover-lift">
          <div className="card-head">
            <h3><BarChart3 size={16} /> Top Categories</h3>
            <button className="btn ghost sm" onClick={() => setPage("analytics")}>
              Analytics <ChevronRight size={14} />
            </button>
          </div>
          {categoryTotals.length === 0 ? (
            <div className="empty">
              <div className="empty-art"><BarChart3 size={36} /></div>
              <p>No expense data to chart yet.</p>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
              <DonutChart size={160}
                centerValue={fmtCompact(totalCatSpend)}
                centerLabel="Total"
                segments={categoryTotals.map(([name, v]) => ({ value: v, color: getCat(name).color }))} />
              <div style={{ flex: 1, minWidth: 160 }}>
                {categoryTotals.map(([name, v]) => {
                  const cat = getCat(name);
                  const I = cat.Icon;
                  const pct = (v / totalCatSpend) * 100;
                  return (
                    <div key={name} style={{ marginBottom: 10 }}>
                      <div className="row between" style={{ marginBottom: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                          <I size={14} style={{ color: cat.color }} /> {name}
                        </span>
                        <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>{pct.toFixed(0)}%</span>
                      </div>
                      <ProgressBar value={v} max={totalCatSpend} color={cat.grad} height={5} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>



  {/* Recurring + Anomaly intelligence row */}
      <div className="grid-2" style={{ marginTop: 18 }}>
        <RecurringCard transactions={transactions} />
        <AnomalyCard transactions={transactions} />
      </div>


       {/* Tip / Quote of the day */}
      {tip && (
        <div className="quote-card fade-in" style={{ marginBottom: 22 }}>
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <Sparkle size={14} style={{ color: "var(--brand-violet)" }} />
            <span className="chip" style={{ background: "var(--bg-tint)", color: "var(--brand-violet)" }}>
              FINANCE WISDOM
            </span>
          </div>
          <div className="q">"{tip.content}"</div>
          <div className="a">— {tip.author}</div>
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value, delta, icon: Icon, grad, trendUp = true }) {
  return (
    <div className="kpi">
      <div className="icon-wrap" style={{ background: grad }}><Icon size={20} /></div>
      <div className="lbl">{label}</div>
      <div className="val">{value}</div>
      {delta && (
        <div className={`delta ${trendUp ? "up" : "down"}`}>
          {trendUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />} {delta}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Transactions Page
// ─────────────────────────────────────────────────────────────────────────────
function TransactionsPage({ transactions, onAdd, onEdit, onDelete, loading }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmId, setConfirmId] = useState(null);

  const filtered = useMemo(() =>
    transactions.filter((t) => {
      const matchType = filter === "all" || t.type === filter;
      const matchSearch = !search ||
        t.title?.toLowerCase().includes(search.toLowerCase()) ||
        t.category?.toLowerCase().includes(search.toLowerCase());
      return matchType && matchSearch;
    }), [transactions, filter, search]);

  // group by date
  const grouped = useMemo(() => {
    const g = {};
    filtered.forEach((t) => {
      const key = fmtDate(t.date);
      (g[key] = g[key] || []).push(t);
    });
    return g;
  }, [filtered]);

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>Transactions <span className="sub">{filtered.length} entries</span></h1>
        </div>
        <button className="btn primary" onClick={onAdd}>
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="row" style={{ gap: 10, marginBottom: 14 }}>
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title or category…" />
          </div>
        </div>
        <div className="filter-pills">
          {[
            { v: "all", l: "All" },
            { v: "income", l: "Income" },
            { v: "expense", l: "Expense" },
          ].map((f) => (
            <button key={f.v} className={filter === f.v ? "active" : ""} onClick={() => setFilter(f.v)}>
              {f.l}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="empty"><Loader2 size={32} className="spin" /></div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-art"><Receipt size={36} /></div>
            <p>No transactions match your search.</p>
          </div>
        </div>
      ) : (
        Object.entries(grouped).map(([date, items]) => (
          <div key={date} className="card hover-lift" style={{ marginBottom: 14 }}>
            <div className="row between" style={{ marginBottom: 10 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>{date}</span>
              <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>{items.length} items</span>
            </div>
            <div className="stagger">
              {items.map((t) => (
                <div key={t._id} className="tx-row">
                  <CategoryBadge category={t.category} />
                  <div className="tx-meta">
                    <div className="t">{t.title}</div>
                    <div className="s">
                      <span>{t.category}</span>
                      {t.paymentMethod && <>·<span>{t.paymentMethod.replace("_", " ")}</span></>}
                      {t.isRecurring && <span className="chip" style={{ background: "var(--bg-tint)", color: "var(--brand-violet)" }}>
                        <RefreshCw size={10} /> {t.recurringFrequency}
                      </span>}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className={`tx-amount ${t.type}`}>
                      {t.type === "income" ? "+" : "−"}{fmtCurrency(t.amount)}
                    </span>
                    <div className="tx-actions" style={{ marginTop: 4, justifyContent: "flex-end" }}>
                      <button className="btn icon-only" style={{ width: 30, height: 30 }} onClick={() => onEdit(t)}>
                        <Edit3 size={13} />
                      </button>
                      <button className="btn icon-only" style={{ width: 30, height: 30 }} onClick={() => setConfirmId(t._id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {confirmId && (
        <Modal title="Delete transaction?" onClose={() => setConfirmId(null)}>
          <p style={{ color: "var(--muted)", marginBottom: 18 }}>
            This action cannot be undone. The transaction will be permanently removed from MongoDB.
          </p>
          <div className="row" style={{ gap: 10 }}>
            <button className="btn ghost" style={{ flex: 1 }} onClick={() => setConfirmId(null)}>Cancel</button>
            <button className="btn danger" style={{ flex: 1 }} onClick={() => { onDelete(confirmId); setConfirmId(null); }}>
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Analytics
// ─────────────────────────────────────────────────────────────────────────────
function AnalyticsPage({ transactions }) {
  const [trend, setTrend] = useState([]);
  const [breakdown, setBreakdown] = useState([]);

  useEffect(() => {
    apiCall("/analytics/trend?months=6").then((r) => r.success && setTrend(r.data));
    apiCall("/analytics/category-breakdown").then((r) => r.success && setBreakdown(r.data || []));
  }, [transactions]);

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const avg = transactions.length ? transactions.reduce((s, t) => s + t.amount, 0) / transactions.length : 0;
  const largest = transactions.filter((t) => t.type === "expense").reduce((m, t) => Math.max(m, t.amount), 0);

  const catData = breakdown.slice(0, 6);
  const totalCat = catData.reduce((s, c) => s + c.total, 0);
  const maxTrend = Math.max(...trend.map((t) => Math.max(t.income, t.expense)), 1);

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>Analytics <span className="sub">Visualize your money flow</span></h1>
        </div>
        <span className="pill" style={{ background: "var(--bg-tint)", color: "var(--brand-violet)" }}>
          <BarChart3 size={12} /> Last 6 months
        </span>
      </div>

      {/* Trend bars */}
      <div className="card hover-lift" style={{ marginBottom: 18 }}>
        <div className="card-head">
          <h3><TrendingUp size={16} /> Income vs Expense — 6 Month Trend</h3>
          <div className="row" style={{ gap: 12 }}>
            <span className="row" style={{ gap: 4, fontSize: 12, color: "var(--muted)" }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--grad-emerald)" }} /> Income
            </span>
            <span className="row" style={{ gap: 4, fontSize: 12, color: "var(--muted)" }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--grad-rose)" }} /> Expense
            </span>
          </div>
        </div>
        {trend.length === 0 ? (
          <div className="empty"><Loader2 size={24} className="spin" /></div>
        ) : (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 180, padding: "10px 0" }}>
            {trend.map((m, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "flex-end", gap: 4 }}>
                  <div style={{
                    flex: 1, background: "var(--grad-emerald)",
                    height: `${(m.income / maxTrend) * 100}%`,
                    borderRadius: "8px 8px 0 0",
                    minHeight: 4,
                    boxShadow: "var(--shadow-glow-emerald)",
                    transition: "height 0.8s cubic-bezier(0.16,1,0.3,1)",
                  }} title={`Income: ${fmtCurrency(m.income)}`} />
                  <div style={{
                    flex: 1, background: "var(--grad-rose)",
                    height: `${(m.expense / maxTrend) * 100}%`,
                    borderRadius: "8px 8px 0 0",
                    minHeight: 4,
                    boxShadow: "var(--shadow-glow-rose)",
                    transition: "height 0.8s cubic-bezier(0.16,1,0.3,1)",
                  }} title={`Expense: ${fmtCurrency(m.expense)}`} />
                </div>
                <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600 }}>{m.month?.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid-2">
        {/* Donut */}
        <div className="card hover-lift">
          <div className="card-head">
            <h3><PieIcon /> Category Breakdown</h3>
          </div>
          {catData.length === 0 ? (
            <div className="empty"><p>No expense data yet.</p></div>
          ) : (
            <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
              <DonutChart size={180}
                centerValue={fmtCompact(totalCat)}
                centerLabel="Spent"
                segments={catData.map((c) => ({ value: c.total, color: getCat(c.category).color }))} />
              <div style={{ flex: 1, minWidth: 180 }}>
                {catData.map((c) => {
                  const cat = getCat(c.category);
                  const I = cat.Icon;
                  return (
                    <div key={c.category} style={{ marginBottom: 10 }}>
                      <div className="row between" style={{ marginBottom: 4 }}>
                        <span style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                          <I size={14} style={{ color: cat.color }} /> {c.category}
                        </span>
                        <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>{fmtCurrency(c.total)}</span>
                      </div>
                      <ProgressBar value={c.total} max={totalCat} color={cat.grad} height={5} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Stats grid */}
        <div className="card hover-lift">
          <div className="card-head"><h3><Award size={16} /> Lifetime Summary</h3></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <StatBox icon={ArrowUpRight} label="Total Income" value={fmtCurrency(totalIncome)} color="var(--grad-emerald)" />
            <StatBox icon={ArrowDownRight} label="Total Expense" value={fmtCurrency(totalExpense)} color="var(--grad-rose)" />
            <StatBox icon={Activity} label="Avg Transaction" value={fmtCurrency(avg)} color="var(--grad-hero)" />
            <StatBox icon={Flame} label="Largest Expense" value={fmtCurrency(largest)} color="var(--grad-amber)" />
          </div>
        </div>
      </div>
    </div>
  );
}

function PieIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  );
}

function StatBox({ icon: Icon, label, value, color }) {
  return (
    <div style={{ padding: 16, borderRadius: "var(--r-md)", background: "var(--bg-soft)", border: "1px solid var(--border)" }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: color, color: "#fff", display: "grid", placeItems: "center", marginBottom: 10 }}>
        <Icon size={18} />
      </div>
      <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600 }}>{label}</div>
      <div className="display" style={{ fontWeight: 700, fontSize: 18, marginTop: 2 }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Goals
// ─────────────────────────────────────────────────────────────────────────────
const GOAL_ICONS = [
  { v: "🏠", Icon: Home }, { v: "🚗", Icon: Car }, { v: "✈️", Icon: Plane },
  { v: "💻", Icon: Briefcase }, { v: "🎓", Icon: GraduationCap },
  { v: "💍", Icon: Gift }, { v: "🏖️", Icon: Sun }, { v: "💪", Icon: Trophy },
];

function GoalsPage({ onToast }) {
  const [goals, setGoals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", targetAmount: "", deadline: "", contributionType: "monthly", icon: "🎯", color: "#6d28d9" });
  const [loading, setLoading] = useState(true);
  const [flipped, setFlipped] = useState(null);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    const r = await apiCall("/goals");
    if (r.success) setGoals(r.data);
    setLoading(false);
  }, []);
  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const add = async (e) => {
    e.preventDefault();
    const r = await apiCall("/goals", { method: "POST", body: { ...form, targetAmount: parseFloat(form.targetAmount) } });
    if (r.success) {
      onToast("Goal created!", "success");
      fetchGoals(); setShowForm(false);
      setForm({ title: "", targetAmount: "", deadline: "", contributionType: "monthly", icon: "🎯", color: "#6d28d9" });
    } else onToast(r.message || "Failed", "error");
  };

  const contribute = async (id, amount) => {
    const r = await apiCall(`/goals/${id}/contribute`, { method: "PUT", body: { amount } });
    if (r.success) { onToast(`+${fmtCurrency(amount)} contributed`, "success"); fetchGoals(); }
  };

  const remove = async (id) => {
    const r = await apiCall(`/goals/${id}`, { method: "DELETE" });
    if (r.success) { onToast("Goal removed", "info"); fetchGoals(); }
  };

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>Savings Goals <span className="sub">{goals.length} active · tap card to flip</span></h1>
        </div>
        <button className="btn primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> New Goal
        </button>
      </div>

      {loading ? (
        <div className="empty"><Loader2 size={32} className="spin" /></div>
      ) : goals.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-art"><Target size={36} /></div>
            <p>No goals yet. Set your first dream and watch it grow.</p>
            <button className="btn primary" style={{ marginTop: 12 }} onClick={() => setShowForm(true)}>
              <Plus size={16} /> Create First Goal
            </button>
          </div>
        </div>
      ) : (
        <div className="grid-2 stagger">
          {goals.map((goal) => {
            const progress = Math.min(100, ((goal.currentAmount || 0) / goal.targetAmount) * 100);
            const isFlipped = flipped === goal._id;
            return (
              <div key={goal._id} className={`flip-card ${isFlipped ? "flipped" : ""}`} style={{ minHeight: 320 }}>
                <div className="flip-card-inner" style={{ minHeight: 320 }}>
                  <div className="card hover-lift flip-face" onClick={() => setFlipped(isFlipped ? null : goal._id)} style={{ cursor: "pointer" }}>
                    <div className="goal-cover zoom-hover" style={{
                      background: `linear-gradient(135deg, ${goal.color || "#8b5cf6"}33, ${goal.color || "#6d28d9"}66)`,
                    }}>
                      <span style={{ fontSize: 64, filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}>
                        {goal.icon || "🎯"}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{goal.title}</h3>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 12 }}>
                      <Calendar size={11} style={{ display: "inline", marginRight: 4 }} />
                      {fmtDate(goal.deadline)} · {goal.daysLeft ?? "—"} days left
                    </div>
                    <ProgressBar value={goal.currentAmount} max={goal.targetAmount} height={10}
                      color={`linear-gradient(135deg, ${goal.color || "#8b5cf6"}, ${goal.color || "#6d28d9"})`} />
                    <div className="row between" style={{ marginTop: 8 }}>
                      <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: goal.color || "var(--brand-violet)" }}>
                        {fmtCurrency(goal.currentAmount)}
                      </span>
                      <span className="muted" style={{ fontSize: 12 }}>
                        of {fmtCurrency(goal.targetAmount)}
                      </span>
                    </div>
                    <div className="row between" style={{ marginTop: 6 }}>
                      <span className="chip" style={{ background: "var(--bg-tint)", color: "var(--brand-violet)" }}>
                        {progress.toFixed(1)}% complete
                      </span>
                      <span className="dim" style={{ fontSize: 11 }}>
                        Tap to contribute →
                      </span>
                    </div>
                  </div>

                  {/* Back face */}
                  <div className="card flip-back" style={{ display: "flex", flexDirection: "column" }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
                      Contribute to {goal.title}
                    </h3>
                    <p className="muted" style={{ fontSize: 13, marginBottom: 16 }}>
                      Quick add a contribution. {fmtCurrency(Math.max(0, goal.targetAmount - goal.currentAmount))} remaining.
                    </p>
                    <div className="grid-3" style={{ gap: 8, marginBottom: 12 }}>
                      {[25, 50, 100, 200, 500, 1000].map((amt) => (
                        <button key={amt} className="btn ghost sm" onClick={(e) => { e.stopPropagation(); contribute(goal._id, amt); }}>
                          +{fmtCompact(amt)}
                        </button>
                      ))}
                    </div>
                    <button className="btn primary" style={{ marginBottom: 8 }} onClick={(e) => {
                      e.stopPropagation();
                      const a = parseFloat(prompt("Enter custom amount:"));
                      if (a > 0) contribute(goal._id, a);
                    }}>
                      <DollarSign size={14} /> Custom Amount
                    </button>
                    <div className="row" style={{ marginTop: "auto", gap: 8 }}>
                      <button className="btn ghost" style={{ flex: 1 }} onClick={(e) => { e.stopPropagation(); setFlipped(null); }}>
                        <ArrowRight size={14} style={{ transform: "scaleX(-1)" }} /> Back
                      </button>
                      <button className="btn ghost" style={{ color: "var(--brand-rose)" }} onClick={(e) => { e.stopPropagation(); remove(goal._id); }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <Modal title="Create a new goal" onClose={() => setShowForm(false)}>
          <form onSubmit={add}>
            <Field label="Choose an icon">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["🎯", "🏠", "🚗", "💻", "✈️", "🏖️", "🎓", "💍", "💪", "🎵", "📷", "⌚"].map((ic) => (
                  <button key={ic} type="button" onClick={() => setForm((f) => ({ ...f, icon: ic }))}
                    style={{
                      width: 48, height: 48, borderRadius: 12, fontSize: 24,
                      border: form.icon === ic ? "2px solid var(--brand-violet)" : "1.5px solid var(--border)",
                      background: form.icon === ic ? "var(--bg-tint)" : "var(--bg-soft)",
                      transition: "all 0.2s", transform: form.icon === ic ? "scale(1.1)" : "scale(1)",
                    }}>{ic}</button>
                ))}
              </div>
            </Field>
            <Field label="Color">
              <div style={{ display: "flex", gap: 8 }}>
                {["#6d28d9", "#0ea5e9", "#059669", "#d97706", "#e11d48", "#7c3aed"].map((c) => (
                  <button key={c} type="button" onClick={() => setForm((f) => ({ ...f, color: c }))}
                    style={{
                      width: 36, height: 36, borderRadius: "50%", background: c,
                      border: form.color === c ? "3px solid #fff" : "3px solid transparent",
                      boxShadow: form.color === c ? `0 0 0 2px ${c}` : "var(--shadow-sm)",
                      transition: "all 0.2s",
                    }} />
                ))}
              </div>
            </Field>
            <Field label="Goal Title" required>
              <input value={form.title} onChange={set("title")} placeholder="e.g. Dream Vacation to Bali" />
            </Field>
            <div className="field-row">
              <Field label="Target Amount" required>
                <input type="number" min="1" value={form.targetAmount} onChange={set("targetAmount")} placeholder="5000" />
              </Field>
              <Field label="Deadline" required>
                <input type="date" value={form.deadline} onChange={set("deadline")} />
              </Field>
            </div>
            <Field label="Contribution Frequency">
              <select value={form.contributionType} onChange={set("contributionType")}>
                {["daily", "weekly", "monthly", "yearly", "manual"].map((f) => (
                  <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>
                ))}
              </select>
            </Field>
            <div className="row" style={{ gap: 10, marginTop: 10 }}>
              <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn primary" style={{ flex: 2 }}>
                <Sparkles size={16} /> Create Goal
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Budgets
// ─────────────────────────────────────────────────────────────────────────────
function BudgetsPage({ transactions, onToast }) {
  const [budgets, setBudgets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: "Food & Dining", limit: "", period: "monthly" });
  const [loading, setLoading] = useState(true);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    const r = await apiCall("/budgets");
    if (r.success) setBudgets(r.data);
    setLoading(false);
  }, []);
  useEffect(() => { fetchBudgets(); }, [fetchBudgets, transactions]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const add = async (e) => {
    e.preventDefault();
    const cat = getCat(form.category);
    const r = await apiCall("/budgets", {
      method: "POST",
      body: { ...form, limit: parseFloat(form.limit), icon: form.category[0], color: cat.color },
    });
    if (r.success) { onToast("Budget created!", "success"); fetchBudgets(); setShowForm(false); }
    else onToast(r.message || "Failed", "error");
  };

  const remove = async (id) => {
    const r = await apiCall(`/budgets/${id}`, { method: "DELETE" });
    if (r.success) { onToast("Budget removed", "info"); fetchBudgets(); }
  };

  const expenseCats = CATEGORIES.filter((c) =>
    !["Salary", "Freelance", "Investment", "Business", "Gift", "Other Income"].includes(c.name)
  );

  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + (b.spent || 0), 0);
  const overallPct = totalBudget ? (totalSpent / totalBudget) * 100 : 0;

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>Budgets <span className="sub">Set limits. Stay on track.</span></h1>
        </div>
        <button className="btn primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> New Budget
        </button>
      </div>

      {budgets.length > 0 && (
        <div className="card hover-lift" style={{ marginBottom: 18, background: "var(--grad-violet-soft)" }}>
          <div className="row between" style={{ marginBottom: 12 }}>
            <div>
              <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>OVERALL BUDGET</div>
              <div className="display" style={{ fontSize: 28, fontWeight: 700 }}>
                {fmtCurrency(totalSpent)} <span className="muted" style={{ fontSize: 16, fontWeight: 500 }}>/ {fmtCurrency(totalBudget)}</span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="display" style={{ fontSize: 32, fontWeight: 800, color: overallPct > 90 ? "var(--brand-rose)" : "var(--brand-violet)" }}>
                {overallPct.toFixed(0)}%
              </div>
              <div className="muted" style={{ fontSize: 11 }}>used</div>
            </div>
          </div>
          <ProgressBar value={totalSpent} max={totalBudget} height={12} />
          <div className="row between" style={{ marginTop: 10 }}>
            <span className="row" style={{ gap: 4, fontSize: 12 }}>
              <ArrowDownRight size={12} style={{ color: "var(--brand-rose)" }} />
              Spent: <strong>{fmtCurrency(totalSpent)}</strong>
            </span>
            <span className="row" style={{ gap: 4, fontSize: 12 }}>
              <PiggyBank size={12} style={{ color: "var(--brand-emerald)" }} />
              Left: <strong>{fmtCurrency(Math.max(0, totalBudget - totalSpent))}</strong>
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="empty"><Loader2 size={32} className="spin" /></div>
      ) : budgets.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-art"><Wallet size={36} /></div>
            <p>No budgets yet. Cap your spending to crush your goals faster.</p>
            <button className="btn primary" style={{ marginTop: 12 }} onClick={() => setShowForm(true)}>
              <Plus size={16} /> Create Your First Budget
            </button>
          </div>
        </div>
      ) : (
        <div className="grid-2 stagger">
          {budgets.map((b) => {
            const cat = getCat(b.category);
            const I = cat.Icon;
            const pct = Math.min(100, ((b.spent || 0) / b.limit) * 100);
            const over = (b.spent || 0) > b.limit;
            return (
              <div key={b._id} className="card hover-lift">
                <div className="row between" style={{ marginBottom: 14 }}>
                  <div className="row" style={{ gap: 10 }}>
                    <div className="tx-ico" style={{ background: cat.grad }}>
                      <I size={20} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: 15, fontWeight: 700 }}>{b.category}</h4>
                      <div className="muted" style={{ fontSize: 11, textTransform: "capitalize" }}>{b.period} budget</div>
                    </div>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    {over && (
                      <span className="chip" style={{ background: "var(--expense-soft)", color: "var(--expense)" }}>
                        <AlertTriangle size={11} /> Over
                      </span>
                    )}
                    <button className="btn icon-only" style={{ width: 32, height: 32 }} onClick={() => remove(b._id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <ProgressBar value={b.spent || 0} max={b.limit} height={10} color={cat.grad} />
                <div className="row between" style={{ marginTop: 10 }}>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: over ? "var(--brand-rose)" : "var(--ink)" }}>
                    {fmtCurrency(b.spent || 0)} / {fmtCurrency(b.limit)}
                  </span>
                  <span className={`chip`} style={{
                    background: pct > 90 ? "var(--expense-soft)" : pct > 70 ? "var(--warning-soft)" : "var(--income-soft)",
                    color: pct > 90 ? "var(--expense)" : pct > 70 ? "var(--warning)" : "var(--income)",
                  }}>
                    {pct.toFixed(0)}% used
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <Modal title="New budget" onClose={() => setShowForm(false)}>
          <form onSubmit={add}>
            <Field label="Category" required>
              <select value={form.category} onChange={set("category")}>
                {expenseCats.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Spending Limit (USD)" required>
              <input type="number" min="1" value={form.limit} onChange={set("limit")} placeholder="500" />
            </Field>
            <Field label="Period">
              <select value={form.period} onChange={set("period")}>
                {["weekly", "monthly", "yearly"].map((p) => (
                  <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </Field>
            <div className="row" style={{ gap: 10, marginTop: 10 }}>
              <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn primary" style={{ flex: 2 }}>
                <Plus size={16} /> Create Budget
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAP (real Leaflet + OpenStreetMap)
// ─────────────────────────────────────────────────────────────────────────────
const CITY_POOL = [
  { name: "New York", lat: 40.7128, lng: -74.006 },
  { name: "London", lat: 51.5072, lng: -0.1276 },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "Paris", lat: 48.8566, lng: 2.3522 },
  { name: "Dubai", lat: 25.2048, lng: 55.2708 },
  { name: "Singapore", lat: 1.3521, lng: 103.8198 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093 },
  { name: "Karachi", lat: 24.8607, lng: 67.0011 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Cape Town", lat: -33.9249, lng: 18.4241 },
  { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 },
  { name: "Toronto", lat: 43.6532, lng: -79.3832 },
];

function makeDivIcon(category, type) {
  const cat = getCat(category);
  const color = type === "income" ? "#059669" : cat.color;
  return L.divIcon({
    className: "",
    html: `<div class="map-marker pin-pop" style="background: linear-gradient(135deg, ${color}, ${cat.color});">
             <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
               <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
             </svg>
           </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
}

function MapPage({ transactions }) {
  const points = useMemo(() =>
    transactions.slice(0, 30).map((t, i) => ({
      ...t,
      ...CITY_POOL[i % CITY_POOL.length],
    })), [transactions]);

  const totalByCity = useMemo(() => {
    const m = {};
    points.forEach((p) => {
      m[p.name] = (m[p.name] || 0) + p.amount;
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [points]);

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>Global Spending Map <span className="sub">Where your money traveled</span></h1>
        </div>
        <span className="pill online"><span className="ring-dot" />LIVE</span>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <div className="card hover-lift" style={{ padding: 8 }}>
          <MapContainer center={[20, 10]} zoom={2} scrollWheelZoom={true} style={{ height: 420, borderRadius: "var(--r-lg)" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {points.map((p, i) => (
              <Marker key={p._id + i} position={[p.lat, p.lng]} icon={makeDivIcon(p.category, p.type)}>
                <Popup>
                  <div style={{ minWidth: 160, fontFamily: "var(--font-sans)" }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>{p.title}</div>
                    <div style={{ fontSize: 12, color: "#666" }}>{p.name} · {p.category}</div>
                    <div style={{ marginTop: 8, fontWeight: 700, fontSize: 16, color: p.type === "income" ? "#059669" : "#e11d48" }}>
                      {p.type === "income" ? "+" : "−"}{fmtCurrency(p.amount)}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="card hover-lift">
          <div className="card-head"><h3><Globe size={16} /> Top Cities</h3></div>
          {totalByCity.length === 0 ? (
            <div className="empty">
              <div className="empty-art"><MapIcon size={36} /></div>
              <p>Add transactions to see your spending map.</p>
            </div>
          ) : (
            <div className="stagger">
              {totalByCity.map(([city, total], i) => (
                <div key={city} className="row between" style={{ padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                  <div className="row" style={{ gap: 10 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 12,
                      background: `linear-gradient(135deg, var(--brand-violet), var(--brand-indigo))`,
                      color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13,
                    }}>{i + 1}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{city}</div>
                      <div className="muted" style={{ fontSize: 11 }}>City</div>
                    </div>
                  </div>
                  <div className="mono" style={{ fontWeight: 700, fontSize: 13 }}>{fmtCurrency(total)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AI INSIGHTS — rule-based analysis of real user data
// ─────────────────────────────────────────────────────────────────────────────
function AiPage({ transactions, summary }) {
  const insights = useMemo(() => {
    const out = [];
    const income = summary?.monthly?.income || 0;
    const expense = summary?.monthly?.expense || 0;
    const saved = income - expense;
    const rate = income > 0 ? (saved / income) * 100 : 0;

    // Savings rate
    if (income > 0) {
      if (rate >= 30) out.push({
        tone: "success", Icon: Trophy,
        title: "Outstanding savings rate!",
        body: `You're saving ${rate.toFixed(0)}% of your income this month — well above the recommended 20%. Keep it up and consider boosting your investment allocation.`,
      });
      else if (rate >= 10) out.push({
        tone: "info", Icon: TrendingUp,
        title: "Healthy savings momentum",
        body: `You're saving ${rate.toFixed(0)}% of your income. The ideal target is 20% — review your top spending categories below for a quick win.`,
      });
      else out.push({
        tone: "warn", Icon: AlertTriangle,
        title: "Savings need attention",
        body: `Only ${rate.toFixed(0)}% of income saved this month. Aim for at least 10% — start with the biggest expense category and trim 15%.`,
      });
    }

    // Top category
    const catMap = {};
    transactions.filter((t) => t.type === "expense").forEach((t) => {
      catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    });
    const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    if (sorted[0]) {
      const [cat, total] = sorted[0];
      const pct = expense ? (total / expense) * 100 : 0;
      out.push({
        tone: pct > 40 ? "warn" : "info", Icon: Crown,
        title: `${cat} dominates your spending`,
        body: `${pct.toFixed(0)}% of expenses (${fmtCurrency(total)}) go to ${cat}. ${pct > 40 ? "Consider setting a strict budget here." : "This is within healthy range."}`,
      });
    }

    // Recurring detection
    const recurring = transactions.filter((t) => t.isRecurring);
    if (recurring.length > 0) {
      const total = recurring.reduce((s, t) => s + t.amount, 0);
      out.push({
        tone: "info", Icon: RefreshCw,
        title: `${recurring.length} recurring commitments`,
        body: `Locked-in ${fmtCurrency(total)} in recurring transactions. Audit subscriptions quarterly to catch ones you no longer use.`,
      });
    }

    // Daily average
    if (expense > 0) {
      const dailyAvg = expense / 30;
      out.push({
        tone: "info", Icon: Calendar,
        title: "Your daily spending pattern",
        body: `You're averaging ${fmtCurrency(dailyAvg)}/day this month. A no-spend Sunday twice a month could save ${fmtCurrency(dailyAvg * 2)}.`,
      });
    }

    // Big expense alert
    const big = transactions.filter((t) => t.type === "expense").sort((a, b) => b.amount - a.amount)[0];
    if (big && big.amount > (expense * 0.15)) {
      out.push({
        tone: "warn", Icon: Flame,
        title: "Spotlight on a major expense",
        body: `"${big.title}" (${fmtCurrency(big.amount)}) is ${((big.amount / Math.max(expense, 1)) * 100).toFixed(0)}% of monthly spend. Worth flagging if it's a one-off.`,
      });
    }

    if (out.length === 0) {
      out.push({
        tone: "info", Icon: Sparkles,
        title: "Welcome to AI Insights",
        body: "Add a few transactions and your personalized financial coaching will appear here.",
      });
    }
    return out;
  }, [transactions, summary]);

  const automations = [
    { Icon: Bell, title: "Smart Alerts", desc: "Get notified when you cross 80% of any budget category." },
    { Icon: RefreshCw, title: "Auto-Categorize", desc: "AI assigns the right category as you type. Trained on your history." },
    { Icon: Target, title: "Goal Forecasting", desc: "Projects when each goal will hit 100% based on your current pace." },
    { Icon: Lightbulb, title: "Spending Coach", desc: "Weekly digest of where you can save without lifestyle changes." },
  ];

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>AI Insights <span className="sub">Personalized analysis of your finances</span></h1>
        </div>
        <span className="ai-tag"><Sparkle size={11} /> POWERED BY AI</span>
      </div>

      <div className="grid-2 stagger" style={{ marginBottom: 22 }}>
        {insights.map((ins, i) => {
          const Icon = ins.Icon;
          const color = ins.tone === "success" ? "var(--grad-emerald)"
            : ins.tone === "warn" ? "var(--grad-amber)" : "var(--grad-hero)";
          return (
            <div key={i} className="ai-card hover-lift">
              <div className="ai-tag" style={{ background: color }}>
                <Sparkle size={11} /> AI INSIGHT
              </div>
              <div className="row" style={{ gap: 12, alignItems: "flex-start" }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: color, color: "#fff",
                  display: "grid", placeItems: "center", flexShrink: 0,
                  boxShadow: "var(--shadow-sm)",
                }}>
                  <Icon size={20} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{ins.title}</h4>
                  <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>{ins.body}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card hover-lift">
        <div className="card-head">
          <h3><Settings size={16} /> AI Automations Active</h3>
          <span className="pill online"><span className="ring-dot" />ENABLED</span>
        </div>
        <div className="grid-2">
          {automations.map((a, i) => {
            const I = a.Icon;
            return (
              <div key={i} className="row" style={{ gap: 12, padding: 12, borderRadius: 12, background: "var(--bg-soft)", border: "1px solid var(--border)" }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12, background: "var(--grad-hero)", color: "#fff",
                  display: "grid", placeItems: "center", flexShrink: 0,
                }}>
                  <I size={18} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{a.title}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{a.desc}</div>
                </div>
                <CheckCircle2 size={18} style={{ color: "var(--brand-emerald)" }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TIPS / NOTES — real quotes via Quotable API
// ─────────────────────────────────────────────────────────────────────────────
function TipsPage() {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchQuotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("https://api.quotable.io/quotes/random?limit=8&tags=success|wisdom|business|money");
      const data = await res.json();
      if (Array.isArray(data)) setQuotes(data);
    } catch {
      // Fallback dataset (still real curated content)
      setQuotes([
        { _id: "1", content: "Do not save what is left after spending, but spend what is left after saving.", author: "Warren Buffett" },
        { _id: "2", content: "Beware of little expenses. A small leak will sink a great ship.", author: "Benjamin Franklin" },
        { _id: "3", content: "It's not how much money you make, but how much money you keep.", author: "Robert Kiyosaki" },
        { _id: "4", content: "The habit of saving is itself an education; it fosters every virtue.", author: "T.T. Munger" },
        { _id: "5", content: "Wealth consists not in having great possessions, but in having few wants.", author: "Epictetus" },
        { _id: "6", content: "Money is a terrible master but an excellent servant.", author: "P.T. Barnum" },
        { _id: "7", content: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
        { _id: "8", content: "Never spend your money before you have it.", author: "Thomas Jefferson" },
      ]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchQuotes(); }, [fetchQuotes]);

  const articles = [
    { title: "The 50/30/20 Rule Explained", tag: "BUDGETING", color: "var(--grad-hero)", read: "5 min", Icon: Wallet },
    { title: "Building an Emergency Fund", tag: "SAVINGS", color: "var(--grad-emerald)", read: "7 min", Icon: PiggyBank },
    { title: "Index Investing for Beginners", tag: "INVESTING", color: "var(--grad-sky)", read: "10 min", Icon: TrendingUp },
    { title: "Side Hustle Ideas That Pay", tag: "INCOME", color: "var(--grad-amber)", read: "8 min", Icon: Briefcase },
  ];

  return (
    <div className="fade-in">
      <div className="page-title">
        <div>
          <h1>Wisdom Library <span className="sub">Real quotes from financial legends</span></h1>
        </div>
        <button className="btn ghost" onClick={fetchQuotes}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Featured article tiles */}
      <div className="grid-2 stagger" style={{ marginBottom: 22 }}>
        {articles.map((a, i) => {
          const I = a.Icon;
          return (
            <div key={i} className="card hover-lift zoom-hover" style={{ cursor: "pointer", padding: 0, overflow: "hidden" }}>
              <div style={{ height: 100, background: a.color, position: "relative", display: "grid", placeItems: "center" }}>
                <I size={48} color="#fff" style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.25))" }} />
                <span className="chip" style={{
                  position: "absolute", top: 12, left: 12,
                  background: "rgba(255,255,255,0.25)", color: "#fff",
                  backdropFilter: "blur(10px)",
                }}>{a.tag}</span>
              </div>
              <div style={{ padding: 16 }}>
                <h4 style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{a.title}</h4>
                <div className="row between">
                  <span className="muted" style={{ fontSize: 12 }}>
                    <BookOpen size={11} style={{ display: "inline", marginRight: 4 }} />
                    {a.read} read
                  </span>
                  <span style={{ fontSize: 12, color: "var(--brand-violet)", fontWeight: 600 }}>
                    Read <ArrowRight size={12} style={{ display: "inline" }} />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <h3 className="display" style={{ fontSize: 22, fontWeight: 700, marginBottom: 14 }}>
        <Sparkle size={18} style={{ display: "inline", marginRight: 8, color: "var(--brand-violet)" }} />
        Today's Wisdom
      </h3>

      {loading ? (
        <div className="empty"><Loader2 size={32} className="spin" /></div>
      ) : (
        <div className="grid-2 stagger">
          {quotes.map((q, i) => (
            <div key={q._id || i} className="quote-card hover-lift" style={{
              borderLeftColor: ["var(--brand-violet)", "var(--brand-rose)", "var(--brand-emerald)", "var(--brand-sky)", "var(--brand-amber)"][i % 5],
            }}>
              <div className="q">"{q.content}"</div>
              <div className="a">— {q.author}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────────────────────────────────────
const PAGES = [
  { id: "dashboard", label: "Home", Icon: Home },
  { id: "transactions", label: "Activity", Icon: Receipt },
  { id: "analytics", label: "Analytics", Icon: BarChart3 },
  { id: "goals", label: "Goals", Icon: Target },
  { id: "budgets", label: "Budgets", Icon: Wallet },
  { id: "map", label: "Map", Icon: MapIcon },
  { id: "ai", label: "AI", Icon: Sparkles },
  { id: "tips", label: "Wisdom", Icon: BookOpen },
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTxForm, setShowTxForm] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [toast, setToast] = useState(null);
  const [backendStatus, setBackendStatus] = useState("checking");
  const [dailyTip, setDailyTip] = useState(null);

  const showToast = useCallback((message, type = "success") => setToast({ message, type }), []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [txRes, sumRes] = await Promise.all([
      apiCall("/transactions?limit=100&sortBy=date&sortOrder=desc"),
      apiCall("/transactions/summary"),
    ]);
    if (txRes.success) setTransactions(txRes.data);
    if (sumRes.success) setSummary(sumRes.data);
    setLoading(false);
  }, []);

 
useEffect(() => {
  fetchAll();
  apiCall("/health")
    .then((r) => setBackendStatus(r.status === "OK" ? "online" : "offline"))
    .catch(() => setBackendStatus("offline"));

  // Fixed: Removed dead third-party API to prevent runtime crashes
  setDailyTip({
    content: "Do not save what is left after spending, but spend what is left after saving.",
    author: "Warren Buffett",
  });
}, [fetchAll]);



  const handleSaveTx = async () => {
    await fetchAll();
    showToast(editTx ? "Transaction updated!" : "Transaction added!", "success");
    setShowTxForm(false);
    setEditTx(null);
  };

  const handleDeleteTx = async (id) => {
    const r = await apiCall(`/transactions/${id}`, { method: "DELETE" });
    if (r.success) { fetchAll(); showToast("Transaction deleted", "info"); }
    else showToast(r.message, "error");
  };

  // Floating background dots
  const dots = useMemo(() => Array.from({ length: 12 }).map((_, i) => ({
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 12}s`,
    duration: `${10 + Math.random() * 8}s`,
    color: ["#a78bfa", "#f472b6", "#60a5fa", "#34d399", "#fbbf24"][i % 5],
  })), []);

  return (
    <>
      {/* Decorative background */}
      <div className="app-bg">
        <div className="bubble b1" />
        <div className="bubble b2" />
        <div className="bubble b3" />
        <div className="bubble b4" />
        {dots.map((d, i) => (
          <span key={i} className="dot" style={{
            left: d.left, bottom: 0, background: d.color,
            animationDelay: d.delay, animationDuration: d.duration,
          }} />
        ))}
      </div>
      <Balloons />
      <SparkleField />

      <div className="shell">
        {/* Sidebar (desktop) */}
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">
              <Wallet size={22} />
            </div>
            <div>
              <div className="brand-name">ExpenseTrack</div>
              <div className="brand-tag">Luxury Finance</div>
            </div>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {PAGES.map((p) => {
              const I = p.Icon;
              return (
                <button key={p.id} className={`nav-item ${page === p.id ? "active" : ""}`} onClick={() => setPage(p.id)}>
                  <I size={18} />
                  <span>{p.label}</span>
                  {page === p.id && <ChevronRight size={14} style={{ marginLeft: "auto" }} />}
                </button>
              );
            })}
          </nav>

          <div className="sidebar-foot">
            <div className="row" style={{ gap: 8, marginBottom: 6 }}>
              <Sparkles size={14} style={{ color: "var(--brand-violet)" }} />
              <strong style={{ fontSize: 12 }}>Pro tip</strong>
            </div>
            <p style={{ fontSize: 11, lineHeight: 1.5, color: "var(--muted)" }}>
              Set a budget for your biggest category to save up to 20% effortlessly.
            </p>
          </div>
        </aside>

        {/* Main */}
        <main className="main">
          {/* Topbar */}
          <header className="topbar">
            <div className="topbar-left">
              <div className="brand">
                <div className="brand-mark"><Wallet size={18} /></div>
                <div>
                  <div className="brand-name" style={{ fontSize: 18 }}>ExpenseTrack</div>
                </div>
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <span className={`pill ${backendStatus === "online" ? "online" : backendStatus === "offline" ? "offline" : "warn"}`}>
                <span className="ring-dot" />
                {backendStatus === "online" ? "MongoDB Live" : backendStatus === "offline" ? "Offline" : "Checking…"}
              </span>
              <button className="btn icon-only" title="Refresh" onClick={fetchAll}>
                <RefreshCw size={16} />
              </button>
            </div>
          </header>

          {backendStatus === "offline" && (
            <div style={{
              margin: "16px 18px 0", padding: "12px 16px",
              borderRadius: "var(--r-md)", background: "var(--warning-soft)",
              border: "1px solid #fbbf24", display: "flex", gap: 10, alignItems: "flex-start",
            }}>
              <AlertTriangle size={18} style={{ color: "var(--warning)", flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13, color: "var(--ink-2)" }}>
                <strong>Backend offline.</strong> Start the Express server with <code style={{ background: "#fff", padding: "1px 6px", borderRadius: 4 }}>npm run backend</code> on port 5000 and ensure MongoDB is running locally.
              </div>
            </div>
          )}

          <div className="page">
            {page === "dashboard" && (
              <Dashboard transactions={transactions} summary={summary} onAdd={() => setShowTxForm(true)} setPage={setPage} tip={dailyTip} />
            )}
            {page === "transactions" && (
              <TransactionsPage transactions={transactions} loading={loading}
                onAdd={() => { setEditTx(null); setShowTxForm(true); }}
                onEdit={(t) => { setEditTx(t); setShowTxForm(true); }}
                onDelete={handleDeleteTx} />
            )}
            {page === "analytics" && <AnalyticsPage transactions={transactions} />}
            {page === "goals" && <GoalsPage onToast={showToast} />}
            {page === "budgets" && <BudgetsPage transactions={transactions} onToast={showToast} />}
            {page === "map" && <MapPage transactions={transactions} />}
            {page === "ai" && <AiPage transactions={transactions} summary={summary} />}
            {page === "tips" && <TipsPage />}
          </div>
        </main>
      </div>

      {/* Bottom Nav (mobile) */}
      <nav className="bottom-nav">
        {PAGES.slice(0, 5).map((p) => {
          const I = p.Icon;
          return (
            <button key={p.id} className={page === p.id ? "active" : ""} onClick={() => setPage(p.id)}>
              <I size={18} />
              <span>{p.label}</span>
            </button>
          );
        })}
      </nav>

      {/* FAB */}
      <button className="fab" onClick={() => { setEditTx(null); setShowTxForm(true); }} title="Add transaction">
        <Plus size={26} />
      </button>

      {/* OCR Receipt Scanner — opens form pre-filled with detected fields */}
      <ReceiptScannerButton
        onPrefill={(data) => {
          setEditTx({
            title: data.title || "",
            amount: data.amount || "",
            category: data.category || "Other",
            type: "expense",
            date: new Date().toISOString(),
          });
          setShowTxForm(true);
        }}
      />

      {/* Modal */}
      {showTxForm && (
        <Modal title={editTx ? "Edit Transaction" : "New Transaction"}
          onClose={() => { setShowTxForm(false); setEditTx(null); }}>
          <TransactionForm onSave={handleSaveTx} onClose={() => { setShowTxForm(false); setEditTx(null); }}
            editData={editTx} onToast={showToast} />
        </Modal>
      )}

      {/* Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Spin keyframe */}
      <style>{`
        .spin { animation: spinkf 1s linear infinite; }
        @keyframes spinkf { to { transform: rotate(360deg); } }
        code { font-family: var(--font-mono); font-size: 12px; }
      `}</style>
    </>
  );
}
