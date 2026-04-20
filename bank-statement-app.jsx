import { useState, useMemo } from "react";

const fmt = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n || 0);

const today = () => new Date().toISOString().split("T")[0];
const EMPTY_TX = { date: today(), description: "", reference: "", credit: "", debit: "", notes: "" };
const DEFAULT_ACCOUNTS = [
  { id: 1, name: "Primary Account", number: "ACC-001-XXXX", openingBalance: 0, transactions: [] },
  { id: 2, name: "Secondary Account", number: "ACC-002-XXXX", openingBalance: 0, transactions: [] },
];

function StatCard({ label, value, sub, icon, grad }) {
  return (
    <div className="rounded-2xl p-4 shadow-md relative overflow-hidden" style={{ background: grad }}>
      <div className="absolute -right-3 -top-3 text-5xl opacity-10 select-none">{icon}</div>
      <p className="text-xs font-bold uppercase tracking-widest text-white/70">{label}</p>
      <p className="text-xl font-black text-white mt-1 leading-tight">{value}</p>
      {sub && <p className="text-xs text-white/60 mt-0.5">{sub}</p>}
    </div>
  );
}

function TransactionModal({ tx, onSave, onClose }) {
  const [form, setForm] = useState({ ...EMPTY_TX, ...tx });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl" style={{ background: "#fdf6ee" }}>
        <div className="px-6 py-4 flex justify-between items-center" style={{ background: "linear-gradient(135deg, #b45309, #92400e)" }}>
          <h3 className="text-white font-black text-lg tracking-tight">{tx?.id ? "Edit Transaction" : "New Transaction"}</h3>
          <button onClick={onClose} className="text-amber-200 hover:text-white text-xl leading-none transition">✕</button>
        </div>
        <div className="p-6 grid grid-cols-2 gap-4">
          {[
            { label: "Date", key: "date", type: "date", span: 2 },
            { label: "Description", key: "description", type: "text", placeholder: "e.g. Salary received", span: 2 },
            { label: "Reference No.", key: "reference", type: "text", placeholder: "UTR / Ref", span: 1 },
          ].map(f => (
            <div key={f.key} className={f.span === 2 ? "col-span-2" : ""}>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#92400e" }}>{f.label}</label>
              <input type={f.type} value={form[f.key]} onChange={set(f.key)} placeholder={f.placeholder}
                className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none border"
                style={{ borderColor: "#d97706", background: "#fffbf5" }} />
            </div>
          ))}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#16a34a" }}>Credit (₹)</label>
            <input type="number" value={form.credit} onChange={set("credit")} placeholder="0.00" min="0"
              className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none border"
              style={{ borderColor: "#86efac", background: "#f0fdf4" }} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#dc2626" }}>Debit (₹)</label>
            <input type="number" value={form.debit} onChange={set("debit")} placeholder="0.00" min="0"
              className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none border"
              style={{ borderColor: "#fca5a5", background: "#fff1f2" }} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#92400e" }}>Notes</label>
            <input value={form.notes} onChange={set("notes")} placeholder="Optional notes"
              className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none border"
              style={{ borderColor: "#d97706", background: "#fffbf5" }} />
          </div>
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose}
            className="flex-1 rounded-xl py-2.5 text-sm font-semibold border transition hover:opacity-80"
            style={{ borderColor: "#d97706", color: "#92400e" }}>Cancel</button>
          <button onClick={() => onSave(form)}
            className="flex-1 text-white rounded-xl py-2.5 text-sm font-black shadow-md hover:opacity-90 transition"
            style={{ background: "linear-gradient(135deg, #d97706, #b45309)" }}>Save Transaction</button>
        </div>
      </div>
    </div>
  );
}

function AccountSheet({ account, onUpdate }) {
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");
  const [filterCat] = useState("All");
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(account.name);

  const txs = useMemo(() => {
    let list = [...account.transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    if (search) list = list.filter(t => t.description.toLowerCase().includes(search.toLowerCase()) || t.reference.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [account.transactions, search, filterCat]);

  const withBalance = useMemo(() => {
    let bal = Number(account.openingBalance) || 0;
    return txs.map(t => {
      bal += (Number(t.credit) || 0) - (Number(t.debit) || 0);
      return { ...t, runningBalance: bal };
    });
  }, [txs, account.openingBalance]);

  const totalCredit = account.transactions.reduce((s, t) => s + (Number(t.credit) || 0), 0);
  const totalDebit = account.transactions.reduce((s, t) => s + (Number(t.debit) || 0), 0);
  const closing = (Number(account.openingBalance) || 0) + totalCredit - totalDebit;

  const saveTransaction = (form) => {
    const txList = [...account.transactions];
    if (form.id) {
      const idx = txList.findIndex(t => t.id === form.id);
      txList[idx] = form;
    } else {
      txList.push({ ...form, id: Date.now() });
    }
    onUpdate({ ...account, transactions: txList });
    setModal(null);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Account Hero */}
      <div className="rounded-3xl p-6 shadow-xl relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #1c4532 0%, #14532d 50%, #166534 100%)" }}>
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: "radial-gradient(circle at 15% 50%, rgba(251,191,36,0.12) 0%, transparent 55%), radial-gradient(circle at 85% 15%, rgba(251,191,36,0.08) 0%, transparent 45%)"
        }} />
        <div className="relative flex items-start justify-between mb-5">
          <div>
            {editingName ? (
              <input autoFocus value={nameVal}
                onChange={e => setNameVal(e.target.value)}
                onBlur={() => { onUpdate({ ...account, name: nameVal }); setEditingName(false); }}
                onKeyDown={e => e.key === "Enter" && (onUpdate({ ...account, name: nameVal }), setEditingName(false))}
                className="rounded-xl px-3 py-1 text-lg font-black focus:outline-none"
                style={{ background: "rgba(255,255,255,0.15)", color: "#fef3c7", border: "1px solid rgba(251,191,36,0.4)" }} />
            ) : (
              <h2 onClick={() => setEditingName(true)}
                className="text-xl font-black cursor-pointer hover:opacity-80 transition"
                style={{ color: "#fef3c7" }}>{account.name} <span className="text-sm opacity-50">✏️</span></h2>
            )}
            <p className="text-xs mt-1 font-mono" style={{ color: "#86efac" }}>{account.number}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest font-bold" style={{ color: "rgba(254,243,199,0.55)" }}>Balance</p>
            <p className="text-3xl font-black" style={{ color: closing >= 0 ? "#fbbf24" : "#f87171" }}>{fmt(closing)}</p>
          </div>
        </div>
        <div className="relative flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "rgba(254,243,199,0.6)" }}>Opening ₹</span>
          <input type="number" value={account.openingBalance}
            onChange={e => onUpdate({ ...account, openingBalance: e.target.value })}
            className="rounded-xl px-3 py-1.5 text-sm font-bold w-36 focus:outline-none"
            style={{ background: "rgba(255,255,255,0.1)", color: "#fef3c7", border: "1px solid rgba(251,191,36,0.3)" }} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Total Credits" value={fmt(totalCredit)}
          sub={`${account.transactions.filter(t => t.credit > 0).length} entries`}
          icon="💰" grad="linear-gradient(135deg, #15803d, #166534)" />
        <StatCard label="Total Debits" value={fmt(totalDebit)}
          sub={`${account.transactions.filter(t => t.debit > 0).length} entries`}
          icon="💸" grad="linear-gradient(135deg, #b91c1c, #991b1b)" />
        <StatCard label="Net Change" value={fmt(totalCredit - totalDebit)}
          sub={totalCredit >= totalDebit ? "Positive flow" : "Negative flow"}
          icon="📊" grad="linear-gradient(135deg, #b45309, #92400e)" />
        <StatCard label="Transactions" value={account.transactions.length}
          sub="total entries" icon="🧾" grad="linear-gradient(135deg, #1d4ed8, #1e40af)" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍  Search description or ref..."
          className="flex-1 rounded-xl px-4 py-2.5 text-sm focus:outline-none border"
          style={{ borderColor: "#d97706", background: "#fffbf5", color: "#1c1917" }} />
        <button onClick={() => setModal({})}
          className="text-white rounded-xl px-5 py-2.5 text-sm font-black shadow-md hover:opacity-90 transition whitespace-nowrap"
          style={{ background: "linear-gradient(135deg, #d97706, #b45309)" }}>
          + Add Entry
        </button>
      </div>

      {/* Table */}
      {withBalance.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border-2 border-dashed" style={{ borderColor: "#d97706", background: "#fffbf5" }}>
          <p className="text-5xl mb-3">📋</p>
          <p className="font-bold" style={{ color: "#92400e" }}>No transactions yet</p>
          <p className="text-sm mt-1" style={{ color: "#b45309" }}>Click "+ Add Entry" to get started</p>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden shadow-md border" style={{ borderColor: "#fde68a" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "linear-gradient(90deg, #1c4532, #14532d)" }}>
                  {["Date","Description","Ref","Credit","Debit","Balance",""].map(h => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                      style={{ color: "#fef3c7" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {withBalance.map((t, i) => (
                  <tr key={t.id} className="border-t transition"
                    style={{ borderColor: "#fde68a", background: i % 2 === 0 ? "#fffbf5" : "#fef9ee" }}>
                    <td className="px-3 py-3 font-mono text-xs whitespace-nowrap" style={{ color: "#78716c" }}>{t.date}</td>
                    <td className="px-3 py-3 font-semibold max-w-[140px] truncate" style={{ color: "#1c1917" }}>
                      {t.description || <span style={{ color: "#d1d5db" }}>—</span>}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs" style={{ color: "#78716c" }}>{t.reference || "—"}</td>
                    <td className="px-3 py-3 text-right font-bold" style={{ color: t.credit > 0 ? "#16a34a" : "#d1d5db" }}>
                      {t.credit > 0 ? fmt(t.credit) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-bold" style={{ color: t.debit > 0 ? "#dc2626" : "#d1d5db" }}>
                      {t.debit > 0 ? fmt(t.debit) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-black"
                      style={{ color: t.runningBalance >= 0 ? "#b45309" : "#dc2626" }}>{fmt(t.runningBalance)}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => setModal(t)}
                          className="text-xs px-2 py-1 rounded-lg transition hover:opacity-80"
                          style={{ color: "#b45309", background: "#fef3c7" }}>✏️</button>
                        <button onClick={() => onUpdate({ ...account, transactions: account.transactions.filter(tx => tx.id !== t.id) })}
                          className="text-xs px-2 py-1 rounded-lg transition hover:opacity-80"
                          style={{ color: "#dc2626", background: "#fff1f2" }}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Summary Footer */}
          <div className="grid grid-cols-3" style={{ background: "#1c4532" }}>
            {[
              { label: "Total Credits", val: fmt(totalCredit), color: "#4ade80" },
              { label: "Total Debits", val: fmt(totalDebit), color: "#f87171" },
              { label: "Closing Balance", val: fmt(closing), color: "#fbbf24" },
            ].map((s, i) => (
              <div key={s.label} className="px-4 py-3 text-center" style={{ borderLeft: i > 0 ? "1px solid #166534" : "none" }}>
                <p className="text-xs uppercase tracking-wider font-bold" style={{ color: "rgba(254,243,199,0.55)" }}>{s.label}</p>
                <p className="font-black text-base mt-0.5" style={{ color: s.color }}>{s.val}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {modal !== null && <TransactionModal tx={modal} onSave={saveTransaction} onClose={() => setModal(null)} />}
    </div>
  );
}

export default function App() {
  const [accounts, setAccounts] = useState(DEFAULT_ACCOUNTS);
  const [activeTab, setActiveTab] = useState(1);
  const active = accounts.find(a => a.id === activeTab);
  const updateAccount = (updated) => setAccounts(prev => prev.map(a => a.id === updated.id ? updated : a));

  return (
    <div className="min-h-screen p-4 sm:p-8" style={{ background: "linear-gradient(160deg, #fef9ee 0%, #fef3c7 40%, #ecfdf5 100%)" }}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-black shadow-xl"
            style={{ background: "linear-gradient(135deg, #d97706, #b45309)", color: "#fff" }}>₹</div>
          <div>
            <h1 className="text-3xl font-black tracking-tight" style={{ color: "#1c1917" }}>Paisa Tracker</h1>
            <p className="text-sm font-medium" style={{ color: "#78716c" }}>Personal bank statement manager</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 p-1.5 rounded-2xl shadow-sm border"
          style={{ background: "rgba(255,255,255,0.8)", borderColor: "#fde68a" }}>
          {accounts.map(a => (
            <button key={a.id} onClick={() => setActiveTab(a.id)}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-black transition-all"
              style={activeTab === a.id
                ? { background: "linear-gradient(135deg, #1c4532, #166534)", color: "#fef3c7", boxShadow: "0 4px 12px rgba(28,69,50,0.4)" }
                : { color: "#78716c" }}>
              {a.name}
            </button>
          ))}
        </div>

        <AccountSheet key={activeTab} account={active} onUpdate={updateAccount} />

        <p className="text-center text-xs mt-8" style={{ color: "#a8a29e" }}>
          Data stored in memory — refresh resets all entries
        </p>
      </div>
    </div>
  );
}
