import { useState, useEffect, useCallback, useMemo } from "react";
import { useUser } from "@clerk/react";

export interface Entry {
  id: string;
  date: string;
  xp: string;
  amount: number;
  type: "lost" | "gained";
  accountId: string | null;
  accountName: string | null;
  balance: number;
}

export interface BankAccount {
  id: string;
  name: string;
  openingBalance: number;
}

export interface ExpenseStore {
  startingMoney: number;
  accounts: BankAccount[];
  entries: Entry[];
}

const STORAGE_KEY = "expense_tracker_data";

function loadFromStorage(key: string): ExpenseStore {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ExpenseStore>;
      return {
        startingMoney: Number(parsed.startingMoney) || 0,
        accounts: Array.isArray(parsed.accounts)
          ? parsed.accounts
              .filter((account) => account && typeof account.id === "string")
              .map((account) => ({
                id: account.id,
                name: String(account.name ?? "Bank account"),
                openingBalance: Math.max(0, Number(account.openingBalance) || 0),
              }))
          : [],
        entries: Array.isArray(parsed.entries)
          ? parsed.entries.map((entry) => ({
              ...entry,
              accountId:
                typeof entry.accountId === "string" ? entry.accountId : null,
              accountName:
                typeof entry.accountName === "string" ? entry.accountName : null,
            }))
          : [],
      };
    }
  } catch {
    /* ignore */
  }
  return { startingMoney: 0, accounts: [], entries: [] };
}

function saveToStorage(key: string, store: ExpenseStore) {
  localStorage.setItem(key, JSON.stringify(store));
}

function getOpeningMoney(store: ExpenseStore): number {
  const bankBalances = store.accounts.reduce(
    (sum, account) => sum + account.openingBalance,
    0,
  );
  return bankBalances > 0 ? bankBalances : store.startingMoney;
}

export function useExpenseStore() {
  const { user, isLoaded } = useUser();
  const storageKey = user?.id ? `${STORAGE_KEY}:${user.id}` : STORAGE_KEY;
  const [store, setStore] = useState<ExpenseStore>(() =>
    loadFromStorage(storageKey),
  );
  const [loadedStorageKey, setLoadedStorageKey] = useState(storageKey);

  useEffect(() => {
    if (loadedStorageKey === storageKey) return;
    setStore(loadFromStorage(storageKey));
    setLoadedStorageKey(storageKey);
  }, [loadedStorageKey, storageKey]);

  useEffect(() => {
    if (!isLoaded || loadedStorageKey !== storageKey) return;
    saveToStorage(storageKey, store);
  }, [isLoaded, loadedStorageKey, storageKey, store]);

  const openingMoney = getOpeningMoney(store);
  const entries = useMemo(
    () => recalcEntries(store.entries, openingMoney),
    [store.entries, openingMoney],
  );
  const visibleStore = useMemo(
    () => ({ ...store, startingMoney: openingMoney, entries }),
    [store, openingMoney, entries],
  );

  const setStartingMoney = useCallback((amount: number) => {
    setStore((prev) => {
      const next = { ...prev, startingMoney: amount };
      return {
        ...next,
        entries: recalcEntries(next.entries, getOpeningMoney(next)),
      };
    });
  }, []);

  const addBankAccount = useCallback((name: string, openingBalance: number) => {
    setStore((prev) => {
      const next = {
        ...prev,
        accounts: [
          ...prev.accounts,
          {
            id: crypto.randomUUID(),
            name: name.trim(),
            openingBalance,
          },
        ],
      };
      return {
        ...next,
        entries: recalcEntries(next.entries, getOpeningMoney(next)),
      };
    });
  }, []);

  const updateBankAccount = useCallback(
    (id: string, name: string, openingBalance: number) => {
      setStore((prev) => {
        const next = {
          ...prev,
          accounts: prev.accounts.map((account) =>
            account.id === id
              ? { ...account, name: name.trim(), openingBalance }
              : account,
          ),
        };
        return {
          ...next,
          entries: recalcEntries(next.entries, getOpeningMoney(next)),
        };
      });
    },
    [],
  );

  const deleteBankAccount = useCallback((id: string) => {
    setStore((prev) => {
      const next = {
        ...prev,
        accounts: prev.accounts.filter((account) => account.id !== id),
      };
      return {
        ...next,
        entries: recalcEntries(next.entries, getOpeningMoney(next)),
      };
    });
  }, []);

  const addEntry = useCallback(
    (
      entry: Omit<Entry, "id" | "balance" | "accountName"> & {
        accountId: string | null;
      },
    ) => {
      setStore((prev) => {
        const account = prev.accounts.find(
          (candidate) => candidate.id === entry.accountId,
        );
        const newEntry: Entry = {
          ...entry,
          accountName: account?.name ?? null,
          id: crypto.randomUUID(),
          balance: 0,
        };

        return {
          ...prev,
          entries: recalcEntries(
            [...prev.entries, newEntry],
            getOpeningMoney(prev),
          ),
        };
      });
    },
    []
  );

  const deleteEntry = useCallback((id: string) => {
    setStore((prev) => {
      const filtered = prev.entries.filter((e) => e.id !== id);
      const recalculated = recalcEntries(filtered, getOpeningMoney(prev));
      return { ...prev, entries: recalculated };
    });
  }, []);

  const updateEntry = useCallback(
    (id: string, fields: Pick<Entry, "date" | "xp" | "amount" | "type">) => {
      setStore((prev) => {
        const updated = prev.entries.map((e) =>
          e.id === id ? { ...e, ...fields } : e
        );
        const recalculated = recalcEntries(updated, getOpeningMoney(prev));
        return { ...prev, entries: recalculated };
      });
    },
    []
  );

  const clearAll = useCallback(() => {
    setStore({ startingMoney: 0, accounts: [], entries: [] });
  }, []);

  // Derived values
  const currentBalance =
    entries.length > 0
      ? entries[entries.length - 1].balance
      : openingMoney;

  const totalLost = entries
    .filter((e) => e.type === "lost")
    .reduce((sum, e) => sum + e.amount, 0);

  const totalGained = entries
    .filter((e) => e.type === "gained")
    .reduce((sum, e) => sum + e.amount, 0);

  const streak = calculateStreak(entries);

  const healthPercent =
    openingMoney > 0
      ? Math.max(0, (currentBalance / openingMoney) * 100)
      : currentBalance > 0
      ? 100
      : 0;

  const totalSavings = currentBalance - openingMoney;
  const hasAchievement = totalSavings > 5000;

  return {
    store: visibleStore,
    currentBalance,
    totalLost,
    totalGained,
    streak,
    healthPercent,
    hasAchievement,
    setStartingMoney,
    addBankAccount,
    updateBankAccount,
    deleteBankAccount,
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
