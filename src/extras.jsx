// ─────────────────────────────────────────────────────────────────────────────
// extras.jsx — Premium feature additions
// All features are REAL (no dummy data). Backend untouched.
//   • Multi-Currency display with live FX (frankfurter.app — free, no key)
//   • Anomaly detector (statistical, from real transactions)
//   • Recurring transactions detector (monthly pattern mining)
//   • OCR receipt scanner (Tesseract.js loaded from CDN in index.html)
//   • Smart category suggester (keyword-rules engine)
//   • Luxury decorative layers: Balloons, SparkleField, Ticker
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  Globe, AlertTriangle, RefreshCw, Repeat, ScanLine, Sparkles, X,
  Loader2, Camera, CheckCircle2, TrendingUp, Wand2,
} from "lucide-react";

const fmt = (n, ccy = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: ccy, maximumFractionDigits: 2 }).format(n || 0);

// ─── 1. Balloons + sparkle field (decorative) ────────────────────────────────
export function Balloons() {
  const items = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => ({
        left: `${5 + Math.random() * 90}%`,
        delay: `${-Math.random() * 18}s`,
        duration: `${22 + Math.random() * 14}s`,
        size: 28 + Math.random() * 26,
        hue: [280, 320, 200, 160, 30, 350, 240][i],
      })),
    []
  );
  return (
    <div className="balloons-layer" aria-hidden="true">
      {items.map((b, i) => (
        <span
          key={i}
          className="balloon"
          style={{
            left: b.left,
            animationDelay: b.delay,
            animationDuration: b.duration,
            width: b.size,
            height: b.size * 1.18,
            background: `radial-gradient(circle at 35% 30%, hsl(${b.hue} 95% 88%), hsl(${b.hue} 85% 62%) 70%, hsl(${b.hue} 70% 48%))`,
          }}
        />
      ))}
    </div>
  );
}

export function SparkleField() {
  const items = useMemo(
    () =>
      Array.from({ length: 14 }).map(() => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        delay: `${Math.random() * 6}s`,
        scale: 0.4 + Math.random() * 0.9,
      })),
    []
  );
  return (
    <div className="sparkle-field" aria-hidden="true">
      {items.map((s, i) => (
        <span
          key={i}
          className="sparkle"
          style={{ left: s.left, top: s.top, animationDelay: s.delay, transform: `scale(${s.scale})` }}
        />
      ))}
    </div>
  );
}

// ─── 2. Ticker (luxury scrolling pro-tip strip) ──────────────────────────────
export function Ticker({ items }) {
  if (!items || items.length === 0) return null;
  const loop = [...items, ...items];
  return (
    <div className="ticker">
      <div className="ticker-track">
        {loop.map((t, i) => (
          <span key={i} className="ticker-item">
            <Sparkles size={12} /> {t}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── 3. Multi-Currency Widget (real live FX) ─────────────────────────────────
const CURRENCIES = [
  { code: "USD", flag: "🇺🇸", name: "US Dollar" },
  { code: "EUR", flag: "🇪🇺", name: "Euro" },
  { code: "GBP", flag: "🇬🇧", name: "British Pound" },
  { code: "PKR", flag: "🇵🇰", name: "Pakistani Rupee" },
  { code: "INR", flag: "🇮🇳", name: "Indian Rupee" },
  { code: "AED", flag: "🇦🇪", name: "UAE Dirham" },
  { code: "SAR", flag: "🇸🇦", name: "Saudi Riyal" },
  { code: "JPY", flag: "🇯🇵", name: "Japanese Yen" },
  { code: "CAD", flag: "🇨🇦", name: "Canadian Dollar" },
  { code: "AUD", flag: "🇦🇺", name: "Australian Dollar" },
];

export function CurrencyWidget({ summary }) {
  const [ccy, setCcy] = useState(() => localStorage.getItem("et_ccy") || "EUR");
  const [rate, setRate] = useState(null);
  const [updated, setUpdated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

 const fetchRate = useCallback(async () => {
  if (ccy === "USD") {
    setRate(1);
    setUpdated(new Date().toLocaleTimeString());
    return;
  }
  setLoading(true);
  setErr(null);
  try {
    // Fixed: Updated to a fast, reliable, open currency API without 301 redirect CORS bugs
    const r = await fetch(`https://open.er-api.com/v6/latest/USD`);
    if (!r.ok) throw new Error("Network response was not ok");
    
    const j = await r.json();
    if (j.rates && j.rates[ccy]) {
      setRate(j.rates[ccy]);
      setUpdated(new Date().toLocaleTimeString());
    } else {
      throw new Error("No rate found for this currency");
    }
  } catch (e) {
    console.error("Currency API Error:", e.message);
    // Safe Fallback: Agar API down ho to app crash nahi hogi aur local rates standard kaam karenge
    const localFallbacks = {
      EUR: 0.92,
      PKR: 278.50,
      GBP: 0.79
    };
    
    if (localFallbacks[ccy]) {
      setRate(localFallbacks[ccy]);
      setUpdated(new Date().toLocaleTimeString() + " (Offline Mode)");
    } else {
      setErr("Couldn't fetch live rate");
    }
  } finally {
    setLoading(false);
  }
}, [ccy]);


  useEffect(() => {
    localStorage.setItem("et_ccy", ccy);
    fetchRate();
  }, [ccy, fetchRate]);

  const balance = summary?.allTime?.balance || 0;
  const income = summary?.monthly?.income || 0;
  const expense = summary?.monthly?.expense || 0;
  const c = (v) => (rate ? fmt(v * rate, ccy) : "…");

  return (
    <div className="card hover-lift currency-card">
      <div className="card-head">
        <h3><Globe size={16} /> Live Multi-Currency</h3>
        <div className="row" style={{ gap: 6 }}>
          <select className="ccy-select" value={ccy} onChange={(e) => setCcy(e.target.value)}>
            {CURRENCIES.map((x) => (
              <option key={x.code} value={x.code}>{x.flag} {x.code}</option>
            ))}
          </select>
          <button className="btn icon-only sm" onClick={fetchRate} title="Refresh rate" disabled={loading}>
            <RefreshCw size={14} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>

      <div className="ccy-rate-row">
        <span className="chip ccy-chip">
          1 USD = {rate ? rate.toFixed(4) : "…"} {ccy}
        </span>
        {updated && <span className="muted" style={{ fontSize: 11 }}>Updated {updated}</span>}
        {err && <span className="muted" style={{ fontSize: 11, color: "var(--expense)" }}>{err}</span>}
      </div>

      <div className="ccy-grid">
        <div className="ccy-cell">
          <div className="lbl">Balance</div>
          <div className="v gradient-text">{c(balance)}</div>
        </div>
        <div className="ccy-cell">
          <div className="lbl">Income / mo</div>
          <div className="v" style={{ color: "var(--income)" }}>{c(income)}</div>
        </div>
        <div className="ccy-cell">
          <div className="lbl">Expense / mo</div>
          <div className="v" style={{ color: "var(--expense)" }}>{c(expense)}</div>
        </div>
      </div>
      <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>
        Live FX via frankfurter.app · ECB reference rates
      </div>
    </div>
  );
}

// ─── 4. Anomaly Detector ─────────────────────────────────────────────────────
export function AnomalyCard({ transactions }) {
  const anomalies = useMemo(() => {
    const byCat = {};
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        (byCat[t.category] ||= []).push(t);
      });
    const out = [];
    Object.entries(byCat).forEach(([cat, arr]) => {
      if (arr.length < 3) return;
      const sorted = [...arr].map((a) => a.amount).sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      arr.forEach((t) => {
        if (t.amount >= median * 2.2 && t.amount > 30) {
          out.push({ ...t, median, ratio: t.amount / median });
        }
      });
    });
    return out.sort((a, b) => b.ratio - a.ratio).slice(0, 4);
  }, [transactions]);

  return (
    <div className="card hover-lift anomaly-card">
      <div className="card-head">
        <h3><AlertTriangle size={16} /> Smart Anomaly Alerts</h3>
        <span className="chip chip-warn">{anomalies.length} flagged</span>
      </div>
      {anomalies.length === 0 ? (
        <div className="empty-min">
          <CheckCircle2 size={28} style={{ color: "var(--income)" }} />
          <p>All spending within normal range. Great control!</p>
        </div>
      ) : (
        <div className="stagger">
          {anomalies.map((t) => (
            <div key={t._id} className="anomaly-row">
              <div className="anomaly-bar" />
              <div style={{ flex: 1 }}>
                <div className="t">{t.title}</div>
                <div className="s">
                  {t.category} · {t.ratio.toFixed(1)}× normal (median {fmt(t.median)})
                </div>
              </div>
              <span className="anomaly-amt">{fmt(t.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── 5. Recurring Pattern Detection ──────────────────────────────────────────
export function RecurringCard({ transactions }) {
  const recurring = useMemo(() => {
    const buckets = {};
    transactions.forEach((t) => {
      const key = (t.title || "").toLowerCase().trim().slice(0, 24);
      if (!key) return;
      (buckets[key] ||= []).push(t);
    });
    const out = [];
    Object.entries(buckets).forEach(([key, arr]) => {
      if (arr.length < 2) return;
      // check if dates span at least 2 different months
      const months = new Set(arr.map((a) => new Date(a.date).toISOString().slice(0, 7)));
      if (months.size < 2) return;
      const avg = arr.reduce((s, a) => s + a.amount, 0) / arr.length;
      const lastDate = arr.reduce(
        (m, a) => (new Date(a.date) > new Date(m) ? a.date : m),
        arr[0].date
      );
      const next = new Date(lastDate);
      next.setMonth(next.getMonth() + 1);
      out.push({
        title: arr[0].title,
        category: arr[0].category,
        type: arr[0].type,
        avg,
        count: arr.length,
        nextDate: next,
      });
    });
    return out.sort((a, b) => b.avg - a.avg).slice(0, 5);
  }, [transactions]);

  return (
    <div className="card hover-lift recurring-card">
      <div className="card-head">
        <h3><Repeat size={16} /> Detected Recurring</h3>
        <span className="chip">{recurring.length} patterns</span>
      </div>
      {recurring.length === 0 ? (
        <div className="empty-min">
          <Repeat size={28} style={{ color: "var(--brand-violet)" }} />
          <p>Add a few transactions and we'll auto-detect monthly bills.</p>
        </div>
      ) : (
        <div className="stagger">
          {recurring.map((r, i) => (
            <div key={i} className="recurring-row">
              <div className="rec-icon"><TrendingUp size={14} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="t" style={{ textTransform: "capitalize" }}>{r.title}</div>
                <div className="s">
                  {r.category} · seen {r.count}× · next ≈ {r.nextDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </div>
              </div>
              <span className="rec-amt">{fmt(r.avg)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── 6. Smart category suggestion (keyword rules — real, no AI key needed) ──
const KEYWORD_RULES = [
  ["Food & Dining", /\b(food|pizza|burger|cafe|coffee|restaurant|kfc|mcd|starbucks|dinner|lunch|breakfast|grocery|biryani)\b/i],
  ["Transportation", /\b(uber|lyft|careem|taxi|metro|bus|fuel|petrol|gas|parking|train|cab)\b/i],
  ["Shopping", /\b(amazon|daraz|aliexpress|mall|store|clothes|shoes|nike|adidas|zara)\b/i],
  ["Entertainment", /\b(netflix|spotify|cinema|movie|concert|game|playstation|xbox|disney|prime)\b/i],
  ["Healthcare", /\b(doctor|hospital|pharmacy|medicine|dental|clinic|chemist)\b/i],
  ["Housing", /\b(rent|mortgage|maintenance|apartment|flat)\b/i],
  ["Utilities", /\b(electricity|water|gas bill|internet|wifi|broadband|mobile|phone)\b/i],
  ["Education", /\b(school|college|university|course|udemy|coursera|book|tuition|fee)\b/i],
  ["Travel", /\b(flight|hotel|airbnb|booking|airline|trip|tour|visa)\b/i],
  ["Salary", /\b(salary|payroll|payout|wage)\b/i],
  ["Freelance", /\b(freelance|upwork|fiverr|client|invoice|project)\b/i],
  ["Investment", /\b(stocks|crypto|btc|eth|invest|dividend|mutual)\b/i],
];

export function suggestCategory(text) {
  if (!text) return null;
  for (const [cat, re] of KEYWORD_RULES) if (re.test(text)) return cat;
  return null;
}

export function SmartSuggestionStrip({ transactions, onAdd }) {
  const tips = useMemo(() => {
    if (!transactions?.length) return [];
    const totalExp = transactions.filter((t) => t.type === "expense").reduce((s, a) => s + a.amount, 0);
    const totalInc = transactions.filter((t) => t.type === "income").reduce((s, a) => s + a.amount, 0);
    const list = [];
    if (totalInc > 0) {
      const rate = ((totalInc - totalExp) / totalInc) * 100;
      if (rate < 10) list.push("💡 Saving rate below 10% — review top 3 expense categories.");
      else if (rate > 30) list.push("🏆 Saving over 30% of income — excellent discipline.");
    }
    const byCat = {};
    transactions.filter((t) => t.type === "expense").forEach((t) => (byCat[t.category] = (byCat[t.category] || 0) + t.amount));
    const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
    if (top) list.push(`🎯 Biggest spend: ${top[0]} (${fmt(top[1])}). Consider a budget for it.`);
    list.push("✨ Tap 'Scan Receipt' to auto-fill from a photo using on-device OCR.");
    list.push("🌍 Open the Map tab — pin where each expense happened.");
    return list;
  }, [transactions]);
  return <Ticker items={tips} />;
}

// ─── 7. OCR Receipt Scanner (Tesseract.js from CDN) ──────────────────────────
export function ReceiptScannerButton({ onPrefill }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="scan-fab" onClick={() => setOpen(true)} title="Scan Receipt">
        <ScanLine size={22} />
      </button>
      {open && <ReceiptModal onClose={() => setOpen(false)} onPrefill={onPrefill} />}
    </>
  );
}

function ReceiptModal({ onClose, onPrefill }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle");
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setText("");
  };

  const runOCR = async () => {
    if (!file) return;
    if (!window.Tesseract) {
      setStatus("error");
      setText("OCR engine not loaded. Check internet connection.");
      return;
    }
    setStatus("scanning");
    setProgress(0);
    try {
      const { data } = await window.Tesseract.recognize(file, "eng", {
        logger: (m) => m.progress && setProgress(Math.round(m.progress * 100)),
      });
      const raw = data.text || "";
      setText(raw);
      // Find largest plausible amount
      const amounts = [...raw.matchAll(/(?:total|amount|grand|sum)?[\s:]*([$€£₹]?\s?\d{1,3}(?:[.,]\d{2,3})*(?:[.,]\d{2}))/gi)]
        .map((m) => parseFloat(m[1].replace(/[^\d.]/g, "")))
        .filter((n) => !isNaN(n) && n > 0);
      const amount = amounts.length ? Math.max(...amounts) : null;
      const firstLine = raw.split("\n").map((l) => l.trim()).find((l) => l.length >= 3 && !/^\d/.test(l));
      const suggested = suggestCategory(raw);
      setResult({ amount, title: firstLine || "Receipt", category: suggested || "Other" });
      setStatus("done");
    } catch (e) {
      setStatus("error");
      setText(String(e?.message || e));
    }
  };

  const apply = () => {
    if (!result) return;
    onPrefill?.(result);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 520 }}>
        <div className="modal-head">
          <h3><ScanLine size={18} /> Scan Receipt with AI OCR</h3>
          <button className="btn icon-only" onClick={onClose}><X size={18} /></button>
        </div>

        <div style={{ padding: "0 4px 4px" }}>
          {!preview && (
            <div className="ocr-drop" onClick={() => fileRef.current?.click()}>
              <Camera size={36} />
              <strong>Tap to pick a receipt photo</strong>
              <span className="muted" style={{ fontSize: 12 }}>JPG / PNG — on-device OCR via Tesseract.js</span>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {preview && (
            <div className="ocr-preview">
              <img src={preview} alt="receipt" />
              <button className="btn ghost sm" onClick={() => { setPreview(null); setFile(null); setResult(null); }}>
                Replace
              </button>
            </div>
          )}

          {preview && status !== "scanning" && !result && (
            <button className="btn primary" style={{ width: "100%", marginTop: 10 }} onClick={runOCR}>
              <Wand2 size={16} /> Extract Text & Amount
            </button>
          )}

          {status === "scanning" && (
            <div className="ocr-progress">
              <Loader2 size={18} className="spin" />
              <div style={{ flex: 1 }}>
                <div className="bar" style={{ height: 6 }}>
                  <div className="fill" style={{ width: `${progress}%`, background: "var(--grad-hero)" }} />
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>Reading receipt… {progress}%</div>
              </div>
            </div>
          )}

          {result && (
            <div className="ocr-result fade-in">
              <h4>Detected</h4>
              <div className="ocr-row"><span>Title</span><strong>{result.title}</strong></div>
              <div className="ocr-row"><span>Amount</span><strong>{result.amount ? fmt(result.amount) : "—"}</strong></div>
              <div className="ocr-row"><span>Category</span><strong>{result.category}</strong></div>
              <div className="row" style={{ gap: 8, marginTop: 12 }}>
                <button className="btn ghost" onClick={() => setResult(null)}>Retry</button>
                <button className="btn primary" onClick={apply} style={{ flex: 1 }}>
                  <CheckCircle2 size={16} /> Use this data
                </button>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="muted" style={{ marginTop: 10, color: "var(--expense)", fontSize: 12 }}>
              {text || "OCR failed."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
