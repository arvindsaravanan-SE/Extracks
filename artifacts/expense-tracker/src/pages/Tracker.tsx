import { useState, useRef, useEffect } from "react";
import { useExpenseStore } from "@/hooks/useExpenseStore";
import { Trash2, Shield, Flame, TrendingDown, TrendingUp, Wallet, Pencil, Check, X } from "lucide-react";

function useHealthHit(healthPercent: number) {
  const prevRef = useRef(healthPercent);
  const [hit, setHit] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (healthPercent < prevRef.current) {
      setHit(true);
      timer = setTimeout(() => setHit(false), 600);
    }
    prevRef.current = healthPercent;
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [healthPercent]);
  return hit;
}

interface ToastMsg {
  id: string;
  type: "damage" | "reward";
  text: string;
}

export default function Tracker() {
  const {
    store,
    currentBalance,
    totalLost,
    totalGained,
    streak,
    healthPercent,
    hasAchievement,
    setStartingMoney,
    addEntry,
    deleteEntry,
    updateEntry,
  } = useExpenseStore();

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [xp, setXp] = useState("");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [entryType, setEntryType] = useState<"lost" | "gained">("lost");
  const [startMoneyInput, setStartMoneyInput] = useState(
    store.startingMoney > 0 ? store.startingMoney.toString() : ""
  );
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [errors, setErrors] = useState<{ xp?: string; amount?: string }>({});
  const tableRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const bankBalancesSet = store.accounts.some(
    (account) => account.openingBalance > 0,
  );

  useEffect(() => {
    if (
      accountId &&
      !store.accounts.some((account) => account.id === accountId)
    ) {
      setAccountId("");
    } else if (!accountId && store.accounts.length === 1) {
      setAccountId(store.accounts[0].id);
    }
  }, [store.accounts]);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editXp, setEditXp] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editType, setEditType] = useState<"lost" | "gained">("lost");

  function handleEditStart(entry: (typeof store.entries)[0]) {
    setEditingId(entry.id);
    setEditDate(entry.date);
    setEditXp(entry.xp);
    setEditAmount(entry.amount.toString());
    setEditType(entry.type);
  }

  function handleEditSave() {
    if (!editingId) return;
    const amt = parseFloat(editAmount);
    if (!editXp.trim() || isNaN(amt) || amt <= 0) return;
    updateEntry(editingId, {
      date: editDate,
      xp: editXp.trim(),
      amount: amt,
      type: editType,
    });
    setEditingId(null);
  }

  function handleEditCancel() {
    setEditingId(null);
  }

  useEffect(() => {
    setStartMoneyInput(
      store.startingMoney > 0 ? store.startingMoney.toString() : ""
    );
  }, [store.startingMoney]);

  const healthHit = useHealthHit(healthPercent);
  const isDebt = currentBalance < 0;

  const healthBarColor =
    isDebt || healthPercent < 30
      ? "health-red"
      : healthPercent < 70
      ? "health-yellow"
      : "health-green";

  const healthGlow =
    isDebt || healthPercent < 30
      ? "glow-red"
      : healthPercent < 70
      ? "glow-yellow"
      : "glow-green";

  function showToast(type: "damage" | "reward", text: string) {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }

  function handleSetStartingMoney() {
    const val = parseFloat(startMoneyInput);
    if (!isNaN(val) && val >= 0) {
      setStartingMoney(val);
    }
  }

  function validate() {
    const errs: { xp?: string; amount?: string } = {};
    if (!xp.trim()) errs.xp = "XP description required";
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0)
      errs.amount = "Amount must be positive";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleAdd() {
    if (!validate()) return;
    const amt = parseFloat(amount);
    addEntry({
      date,
      xp: xp.trim(),
      amount: amt,
      type: entryType,
      accountId: accountId || null,
    });

    if (entryType === "lost") {
      showToast("damage", `💔 That hurt your wallet — ₹${amt.toLocaleString("en-IN")}`);
    } else {
      showToast("reward", `💪 Great job earning — ₹${amt.toLocaleString("en-IN")}`);
    }

    setXp("");
    setAmount("");
    setErrors({});

    setTimeout(() => {
      amountRef.current?.focus();
      tableRef.current?.scrollTo({ top: tableRef.current.scrollHeight, behavior: "smooth" });
    }, 100);
  }

  function fmt(n: number) {
    return `₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 max-w-5xl mx-auto space-y-5 pb-28 md:pb-6">
      <div className="scan-line" />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pt-2">
        <div className="min-w-0">
          <h1 className="header-title font-orbitron text-2xl font-black text-white tracking-wider">
            EXPENSE<span className="text-primary"> QUEST</span>
          </h1>
          <p className="font-mono-game text-xs text-muted-foreground mt-0.5 tracking-widest">
            MONEY HEALTH TRACKER v1.0
          </p>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 shrink-0">
            <Flame className="w-4 h-4 text-orange-400" />
            <span className="font-orbitron text-xs font-bold text-orange-400 whitespace-nowrap">
              {streak}D STREAK
            </span>
          </div>
        )}
      </div>

      {/* Achievement Banner */}
      {hasAchievement && (
        <div className="achievement-banner flex items-center gap-3">
          <span className="text-2xl">🏆</span>
          <div>
            <p className="font-orbitron text-sm font-bold text-yellow-400">
              ACHIEVEMENT UNLOCKED
            </p>
            <p className="font-mono-game text-xs text-yellow-300/80">
              Saver Level 1 — Total savings exceeded ₹5,000!
            </p>
          </div>
        </div>
      )}

      {/* Dashboard Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Starting Money */}
        <div className="stat-card blue md:col-span-1">
          <div className="corner-decoration corner-tl" />
          <div className="corner-decoration corner-tr" />
          <div className="corner-decoration corner-bl" />
          <div className="corner-decoration corner-br" />
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            START MONEY
          </p>
          <div className="flex items-end gap-2 mt-2">
            <input
              data-testid="input-starting-money"
              type="number"
              className="game-input text-blue-400 font-bold text-lg w-full"
              placeholder="₹0"
              value={startMoneyInput}
              readOnly={bankBalancesSet}
              aria-label={
                bankBalancesSet
                  ? "Starting money from bank account balances"
                  : "Manual starting money"
              }
              onChange={(e) => setStartMoneyInput(e.target.value)}
              onBlur={handleSetStartingMoney}
              onKeyDown={(e) => e.key === "Enter" && handleSetStartingMoney()}
            />
          </div>
          <p className="font-mono-game text-xs text-muted-foreground mt-1">
            {bankBalancesSet
              ? "Total from bank account balances"
              : "Press Enter to set manually"}
          </p>
        </div>

        {/* Current Balance */}
        <div className={`stat-card ${isDebt ? "red" : "green"}`}>
          <Wallet className="w-4 h-4 text-muted-foreground mb-2" />
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            BALANCE
          </p>
          <p
            data-testid="text-current-balance"
            className={`font-orbitron text-xl font-black mt-1 ${
              isDebt ? "text-red-400" : "text-green-400"
            }`}
          >
            {isDebt ? "-" : ""}
            {fmt(currentBalance)}
          </p>
        </div>

        {/* Total Lost */}
        <div className="stat-card red">
          <TrendingDown className="w-4 h-4 text-red-400/60 mb-2" />
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            TOTAL LOST
          </p>
          <p
            data-testid="text-total-lost"
            className="font-orbitron text-xl font-black mt-1 text-red-400"
          >
            {fmt(totalLost)}
          </p>
        </div>

        {/* Total Gained */}
        <div className="stat-card green">
          <TrendingUp className="w-4 h-4 text-green-400/60 mb-2" />
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            TOTAL GAINED
          </p>
          <p
            data-testid="text-total-gained"
            className="font-orbitron text-xl font-black mt-1 text-green-400"
          >
            {fmt(totalGained)}
          </p>
        </div>
      </div>

      {/* Health Bar */}
      <div className="section-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-orbitron text-sm font-bold tracking-widest">
              MONEY HEALTH
            </span>
          </div>
          {isDebt ? (
            <div className="debt-mode-banner">
              <span className="font-orbitron text-xs font-bold text-red-400 tracking-widest">
                ⚠️ DEBT MODE
              </span>
            </div>
          ) : (
            <span className="font-mono-game text-sm text-muted-foreground">
              {Math.min(100, Math.round(healthPercent))}%
            </span>
          )}
        </div>
        <div className={`health-bar-track ${healthGlow}${healthHit ? " hit" : ""}`}>
          <div
            data-testid="health-bar"
            className={`health-bar-fill ${healthBarColor}${healthHit ? " hit" : ""}`}
            style={{ width: `${Math.min(100, Math.max(0, healthPercent))}%` }}
          />
        </div>
        <div className="flex flex-wrap justify-between items-center gap-2">
          <span className="font-mono-game text-xs text-muted-foreground">
            0%
          </span>
          <div className="health-legend flex gap-3">
            <span className="font-mono-game text-xs text-red-400/70 whitespace-nowrap">
              &lt;30% Danger
            </span>
            <span className="font-mono-game text-xs text-yellow-400/70 whitespace-nowrap">
              30-70% Caution
            </span>
            <span className="font-mono-game text-xs text-green-400/70 whitespace-nowrap">
              &gt;70% Safe
            </span>
          </div>
        </div>
      </div>

      {/* Add Entry Form */}
      <div className="section-card space-y-4">
        <h2 className="font-orbitron text-sm font-bold tracking-widest text-muted-foreground">
          ADD ENTRY
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="game-label">Date</label>
            <input
              data-testid="input-date"
              type="date"
              className="game-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="game-label">Amount (₹)</label>
            <input
              data-testid="input-amount"
              type="number"
              className="game-input"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              min="0"
            />
            {errors.amount && (
              <p className="text-red-400 text-xs mt-1 font-mono-game">
                {errors.amount}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="game-label" htmlFor="entry-account">
            Bank Account
          </label>
          <select
            id="entry-account"
            data-testid="select-entry-account"
            className="game-input"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
          >
            <option value="">Manual / unassigned</option>
            {store.accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
          <p className="font-mono-game text-xs text-muted-foreground mt-1">
            Choose the account money leaves or enters.
          </p>
        </div>

        <div>
          <label className="game-label">XP Description</label>
          <input
            data-testid="input-xp"
            type="text"
            className="game-input"
            placeholder="What did you spend/earn?"
            value={xp}
            onChange={(e) => setXp(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          {errors.xp && (
            <p className="text-red-400 text-xs mt-1 font-mono-game">
              {errors.xp}
            </p>
          )}
        </div>

        <div>
          <label className="game-label">Type</label>
          <div className="flex gap-3">
            <button
              data-testid="btn-type-lost"
              className={`btn-game flex-1 ${
                entryType === "lost" ? "btn-selected-lost" : "btn-unselected"
              }`}
              onClick={() => setEntryType("lost")}
            >
              💔 LOST
            </button>
            <button
              data-testid="btn-type-gained"
              className={`btn-game flex-1 ${
                entryType === "gained" ? "btn-selected-gained" : "btn-unselected"
              }`}
              onClick={() => setEntryType("gained")}
            >
              ✨ GAINED
            </button>
          </div>
        </div>

        <button
          data-testid="btn-add-entry"
          className="btn-game btn-primary-game w-full"
          onClick={handleAdd}
        >
          + ADD ENTRY
        </button>
      </div>

      {/* Transaction Table */}
      <div className="section-card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-orbitron text-sm font-bold tracking-widest text-muted-foreground">
            TRANSACTION LOG
          </h2>
          <span className="font-mono-game text-xs text-muted-foreground">
            {store.entries.length} entries
          </span>
        </div>

        {store.entries.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="font-orbitron text-sm tracking-widest opacity-50">
              NO ENTRIES YET
            </p>
            <p className="font-mono-game text-xs mt-1 opacity-30">
              Add your first transaction above
            </p>
          </div>
        ) : (
          <div ref={tableRef} className="overflow-x-auto overflow-y-auto max-h-80 -mx-1">
            <table className="text-sm" style={{ minWidth: "480px", width: "100%" }}>
              <thead>
                <tr className="border-b border-border">
                  {["Date", "XP", "Lost", "Gained", "Balance", ""].map(
                    (h) => (
                      <th
                        key={h}
                        className="font-orbitron text-xs text-muted-foreground tracking-widest py-2 px-2 md:px-3 text-left whitespace-nowrap"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {store.entries.map((entry) =>
                  editingId === entry.id ? (
                    // ── Editing row ──────────────────────────────────────
                    <tr
                      key={entry.id}
                      className="border-b border-border/30 bg-primary/5"
                    >
                      <td className="py-1.5 px-2 md:px-3">
                        <input
                          type="date"
                          className="game-input-inline"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </td>
                      <td className="py-1.5 px-2 md:px-3">
                        <input
                          type="text"
                          className="game-input-inline"
                          value={editXp}
                          onChange={(e) => setEditXp(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleEditSave()}
                          placeholder="Description"
                        />
                      </td>
                      <td colSpan={2} className="py-1.5 px-2 md:px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            className="game-input-inline w-24"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleEditSave()}
                            min="0"
                            placeholder="Amount"
                          />
                          <button
                            className={`edit-type-btn ${editType === "lost" ? "active-lost" : ""}`}
                            onClick={() => setEditType("lost")}
                          >
                            L
                          </button>
                          <button
                            className={`edit-type-btn ${editType === "gained" ? "active-gained" : ""}`}
                            onClick={() => setEditType("gained")}
                          >
                            G
                          </button>
                        </div>
                      </td>
                      <td className="py-1.5 px-2 md:px-3 font-mono-game text-xs text-muted-foreground whitespace-nowrap">
                        —
                      </td>
                      <td className="py-1.5 px-2 md:px-3">
                        <div className="flex items-center gap-2">
                          <button
                            className="text-green-400 hover:text-green-300 transition-colors"
                            onClick={handleEditSave}
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            className="text-muted-foreground hover:text-red-400 transition-colors"
                            onClick={handleEditCancel}
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    // ── Normal row ───────────────────────────────────────
                    <tr
                      key={entry.id}
                      data-testid={`row-entry-${entry.id}`}
                      className={`border-b border-border/30 transition-colors ${
                        entry.type === "lost"
                          ? "table-row-lost"
                          : "table-row-gained"
                      }`}
                    >
                      <td className="table-cell-mobile font-mono-game text-xs text-muted-foreground py-2.5 px-2 md:px-3 whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td
                        className={`table-cell-mobile font-mono-game text-xs md:text-sm py-2.5 px-2 md:px-3 font-medium max-w-[120px] truncate ${
                          entry.type === "lost"
                            ? "text-red-400"
                            : "text-green-400"
                        }`}
                      >
                        <span>{entry.xp}</span>
                        <span className="block truncate text-[10px] text-muted-foreground">
                          {entry.accountName ?? "Manual / unassigned"}
                        </span>
                      </td>
                      <td className="table-cell-mobile font-mono-game text-xs md:text-sm py-2.5 px-2 md:px-3 text-red-400 whitespace-nowrap">
                        {entry.type === "lost" ? fmt(entry.amount) : ""}
                      </td>
                      <td className="table-cell-mobile font-mono-game text-xs md:text-sm py-2.5 px-2 md:px-3 text-green-400 whitespace-nowrap">
                        {entry.type === "gained" ? fmt(entry.amount) : ""}
                      </td>
                      <td
                        className={`table-cell-mobile font-mono-game text-xs md:text-sm py-2.5 px-2 md:px-3 font-bold whitespace-nowrap ${
                          entry.balance < 0 ? "text-red-400" : "text-white"
                        }`}
                      >
                        {entry.balance < 0 ? "-" : ""}
                        {fmt(entry.balance)}
                      </td>
                      <td className="py-2.5 px-2 md:px-3">
                        <div className="flex items-center gap-2">
                          <button
                            className="delete-btn text-muted-foreground hover:text-primary transition-colors"
                            onClick={() => handleEditStart(entry)}
                            title="Edit entry"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            data-testid={`btn-delete-${entry.id}`}
                            className="delete-btn text-muted-foreground hover:text-red-400 transition-colors"
                            onClick={() => deleteEntry(entry.id)}
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Toast messages */}
      <div className="fixed bottom-6 right-6 space-y-2 z-50 toast-container">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`message-toast ${t.type}`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
