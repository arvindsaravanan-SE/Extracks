import { useState, useEffect, useCallback } from "react";

export interface Entry {
  id: string;
  date: string;
  xp: string;
  amount: number;
  type: "lost" | "gained";
  balance: number;
}

export interface ExpenseStore {
  startingMoney: number;
  entries: Entry[];
}

const STORAGE_KEY = "expense_tracker_data";

function loadFromStorage(): ExpenseStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { startingMoney: 0, entries: [] };
}

function saveToStorage(store: ExpenseStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function useExpenseStore() {
  const [store, setStore] = useState<ExpenseStore>(loadFromStorage);

  useEffect(() => {
    saveToStorage(store);
  }, [store]);

  const setStartingMoney = useCallback((amount: number) => {
    setStore((prev) => {
      const next = { ...prev, startingMoney: amount };
      // Recalculate all balances from new starting money
      const recalculated = recalcEntries(next.entries, amount);
      return { ...next, entries: recalculated };
    });
  }, []);

  const addEntry = useCallback(
    (entry: Omit<Entry, "id" | "balance">) => {
      setStore((prev) => {
        const lastBalance =
          prev.entries.length > 0
            ? prev.entries[prev.entries.length - 1].balance
            : prev.startingMoney;

        const balance =
          entry.type === "gained"
            ? lastBalance + entry.amount
            : lastBalance - entry.amount;

        const newEntry: Entry = {
          ...entry,
          id: crypto.randomUUID(),
          balance,
        };

        return { ...prev, entries: [...prev.entries, newEntry] };
      });
    },
    []
  );

  const deleteEntry = useCallback((id: string) => {
    setStore((prev) => {
      const filtered = prev.entries.filter((e) => e.id !== id);
      const recalculated = recalcEntries(filtered, prev.startingMoney);
      return { ...prev, entries: recalculated };
    });
  }, []);

  const updateEntry = useCallback(
    (id: string, fields: Pick<Entry, "date" | "xp" | "amount" | "type">) => {
      setStore((prev) => {
        const updated = prev.entries.map((e) =>
          e.id === id ? { ...e, ...fields } : e
        );
        const recalculated = recalcEntries(updated, prev.startingMoney);
        return { ...prev, entries: recalculated };
      });
    },
    []
  );

  const clearAll = useCallback(() => {
    setStore({ startingMoney: 0, entries: [] });
  }, []);

  // Derived values
  const currentBalance =
    store.entries.length > 0
      ? store.entries[store.entries.length - 1].balance
      : store.startingMoney;

  const totalLost = store.entries
    .filter((e) => e.type === "lost")
    .reduce((sum, e) => sum + e.amount, 0);

  const totalGained = store.entries
    .filter((e) => e.type === "gained")
    .reduce((sum, e) => sum + e.amount, 0);

  const streak = calculateStreak(store.entries);

  const healthPercent =
    store.startingMoney > 0
      ? Math.max(0, (currentBalance / store.startingMoney) * 100)
      : currentBalance > 0
      ? 100
      : 0;

  const totalSavings = currentBalance - store.startingMoney;
  const hasAchievement = totalSavings > 5000;

  return {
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
    clearAll,
  };
}

function recalcEntries(entries: Entry[], startingMoney: number): Entry[] {
  let running = startingMoney;
  return entries.map((e) => {
    if (e.type === "gained") running += e.amount;
    else running -= e.amount;
    return { ...e, balance: running };
  });
}

function calculateStreak(entries: Entry[]): number {
  if (entries.length === 0) return 0;

  const LIMIT = 500;
  // Group expenses by date
  const byDate: Record<string, number> = {};
  for (const e of entries) {
    if (e.type === "lost") {
      byDate[e.date] = (byDate[e.date] || 0) + e.amount;
    }
  }

  const today = new Date();
  let streak = 0;
  let d = new Date(today);

  while (true) {
    const key = d.toISOString().slice(0, 10);
    const spent = byDate[key] || 0;
    if (spent < LIMIT) {
      // Only count if there's at least some data or it's today/yesterday
      const diff = Math.floor(
        (today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diff > 30) break; // cap at 30 day lookback
      streak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}
