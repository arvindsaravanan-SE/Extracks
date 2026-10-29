import { useMemo, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Check,
  ChevronRight,
  CircleHelp,
  Landmark,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useExpenseStore } from "@/hooks/useExpenseStore";

type AccountDraft = { name: string; openingBalance: string };
type AccountErrors = Partial<Record<"name" | "openingBalance", string>>;

const emptyDraft: AccountDraft = { name: "", openingBalance: "" };

function formatMoney(value: number) {
  return `₹${Math.abs(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  })}`;
}

export default function Accounts() {
  const [, setLocation] = useLocation();
  const { user, isLoaded } = useUser();
  const clerk = useClerk();
  const { store, currentBalance, addBankAccount, updateBankAccount, deleteBankAccount } =
    useExpenseStore();

  const [draft, setDraft] = useState<AccountDraft>(emptyDraft);
  const [errors, setErrors] = useState<AccountErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<AccountDraft>(emptyDraft);
  const [editErrors, setEditErrors] = useState<AccountErrors>({});
  const [feedback, setFeedback] = useState("");

  const accounts = useMemo(
    () =>
      store.accounts.map((account) => {
        const activity = store.entries
          .filter((entry) => entry.accountId === account.id)
          .reduce(
            (sum, entry) => sum + (entry.type === "gained" ? entry.amount : -entry.amount),
            0,
          );
        return { ...account, activity, available: account.openingBalance + activity };
      }),
    [store.accounts, store.entries],
  );
  const totalOpening = store.accounts.reduce((sum, account) => sum + account.openingBalance, 0);
  const hasBankStartingMoney = totalOpening > 0;

  function validate(values: AccountDraft): AccountErrors {
    const next: AccountErrors = {};
    const amount = Number(values.openingBalance);
    if (!values.name.trim()) next.name = "Give this account a name.";
    if (
      values.openingBalance.trim() === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      next.openingBalance = "Enter a balance of zero or more.";
    }
    return next;
  }

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    addBankAccount(draft.name.trim(), Number(draft.openingBalance));
    setDraft(emptyDraft);
    setErrors({});
    setFeedback(`${draft.name.trim()} added to your accounts.`);
  }

  function beginEdit(account: (typeof accounts)[number]) {
    setEditingId(account.id);
    setEditDraft({
      name: account.name,
      openingBalance: String(account.openingBalance),
    });
    setEditErrors({});
    setFeedback("");
  }

  function saveEdit(id: string) {
    const nextErrors = validate(editDraft);
    setEditErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    updateBankAccount(id, editDraft.name.trim(), Number(editDraft.openingBalance));
    setEditingId(null);
    setFeedback(`${editDraft.name.trim()} updated.`);
  }

  function removeAccount(id: string, name: string) {
    if (!window.confirm(`Remove ${name} from your accounts?`)) return;
    deleteBankAccount(id);
    if (editingId === id) setEditingId(null);
    setFeedback(`${name} removed.`);
  }

  if (!isLoaded) {
    return (
      <main className="min-h-[70dvh] p-4 md:p-8">
        <div className="mx-auto max-w-5xl space-y-5" aria-label="Loading accounts">
          <div className="h-10 w-56 animate-pulse rounded bg-white/5" />
          <div className="h-36 animate-pulse rounded-xl border border-white/5 bg-white/[0.03]" />
          <div className="h-52 animate-pulse rounded-xl border border-white/5 bg-white/[0.03]" />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="relative min-h-[75dvh] overflow-hidden px-4 py-10 md:px-8 md:py-16">
        <div className="pointer-events-none absolute -right-20 top-8 h-72 w-72 rounded-full bg-green-500/[0.08] blur-3xl" />
        <section className="relative mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-[#101713] shadow-2xl md:grid-cols-[1.05fr_.95fr]">
          <div className="relative flex min-h-[330px] flex-col justify-between overflow-hidden border-b border-white/10 p-7 md:border-b-0 md:border-r md:p-10">
            <div className="absolute inset-0 opacity-40" aria-hidden="true">
              <div className="absolute -right-12 top-12 h-64 w-64 rounded-full border border-green-400/15" />
              <div className="absolute -right-2 top-22 h-48 w-48 rounded-full border border-green-400/10" />
              <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-green-400/50 to-transparent" />
            </div>
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/[0.07] px-3 py-1.5 font-mono-game text-[11px] tracking-[0.16em] text-green-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                YOUR MONEY HQ
              </span>
              <h1 className="mt-8 max-w-md font-orbitron text-3xl font-black leading-tight tracking-wide text-white md:text-4xl">
                Give your balance a <span className="text-green-400">home base.</span>
              </h1>
              <p className="mt-4 max-w-md font-mono-game text-sm leading-6 text-slate-400">
                Sign in to keep your account lineup separate from other users on this browser.
              </p>
            </div>
            <div className="relative mt-10 flex items-center gap-3 text-xs text-slate-500">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-green-400/20 bg-green-400/[0.06] text-green-300">
                <Landmark className="h-4 w-4" />
              </div>
              Manually tracked. Always in your control.
            </div>
          </div>

          <div className="flex flex-col justify-center p-7 md:p-10">
            <p className="font-mono-game text-xs tracking-[0.22em] text-green-400">PLAYER ACCESS</p>
            <h2 className="mt-3 font-orbitron text-xl font-bold text-white">Your quest, your accounts</h2>
            <p className="mt-3 font-mono-game text-sm leading-6 text-slate-400">
              Create an account or sign in to manage bank balances and see how everyday choices move your total.
            </p>
            <div className="mt-8 space-y-3">
              <button
                type="button"
                data-testid="button-sign-in"
                onClick={() => setLocation("/sign-in")}
                className="group flex min-h-12 w-full items-center justify-between rounded-lg border border-green-400/40 bg-green-400 px-5 font-orbitron text-xs font-bold tracking-[0.12em] text-[#07110b] transition hover:bg-green-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101713]"
              >
                SIGN IN
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                data-testid="button-create-account"
                onClick={() => setLocation("/sign-up")}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-5 font-orbitron text-xs font-bold tracking-[0.12em] text-slate-200 transition hover:border-white/30 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300"
              >
                CREATE ACCOUNT
              </button>
            </div>
            <p className="mt-5 text-center font-mono-game text-xs text-slate-500">
              Google and email sign-in are available.
            </p>
            <p className="mt-3 text-center font-mono-game text-[10px] leading-5 text-slate-600">
              Your balances and transactions are stored in this browser and do not sync across devices.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const identity =
    user.fullName || user.primaryEmailAddress?.emailAddress || "Quest player";
  const initials = identity
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-background px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
      <div className="pointer-events-none absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-green-500/[0.045] blur-3xl" />
      <div className="relative mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono-game text-[11px] tracking-[0.22em] text-green-400">PLAYER / ACCOUNTS</p>
            <h1 className="mt-2 font-orbitron text-2xl font-black tracking-wide text-white md:text-3xl">
              Your money <span className="text-green-400">base</span>
            </h1>
            <p className="mt-2 max-w-xl font-mono-game text-sm leading-6 text-slate-400">
              Keep a clear, manual snapshot of the balances behind your everyday money quest.
            </p>
          </div>
          <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101713] p-3 sm:w-auto sm:justify-start">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-green-400/25 bg-green-400/10 font-orbitron text-xs font-bold text-green-300">
                {initials || "Q"}
              </div>
              <div className="min-w-0">
                <p data-testid="text-account-user" className="max-w-[190px] truncate text-sm font-semibold text-slate-100">
                  {identity}
                </p>
                <p className="font-mono-game text-[10px] tracking-widest text-slate-500">SIGNED IN</p>
              </div>
            </div>
            <button
              type="button"
              data-testid="button-sign-out"
              aria-label="Sign out"
              onClick={() => clerk.signOut({ redirectUrl: "/" })}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Account overview">
          <div className="relative overflow-hidden rounded-xl border border-green-400/20 bg-[#101713] p-5">
            <div className="absolute right-4 top-4 text-green-400/20"><Banknote className="h-7 w-7" /></div>
            <p className="font-orbitron text-[10px] tracking-[0.16em] text-slate-500">BANK START MONEY</p>
            <p data-testid="text-total-opening-balance" className="mt-3 font-orbitron text-2xl font-bold text-green-300">
              {formatMoney(totalOpening)}
            </p>
            <p className="mt-1 font-mono-game text-xs text-slate-500">{accounts.length} {accounts.length === 1 ? "account" : "accounts"} in your lineup</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#101713] p-5">
            <p className="font-orbitron text-[10px] tracking-[0.16em] text-slate-500">QUEST BALANCE</p>
            <p data-testid="text-quest-balance" className={`mt-3 font-orbitron text-2xl font-bold ${currentBalance < 0 ? "text-red-300" : "text-slate-100"}`}>
              {currentBalance < 0 ? "−" : ""}{formatMoney(currentBalance)}
            </p>
            <p className="mt-1 font-mono-game text-xs text-slate-500">Across your logged activity</p>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#101713] p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
              {hasBankStartingMoney ? <ArrowUpRight className="h-5 w-5" /> : <CircleHelp className="h-5 w-5" />}
            </div>
            <p data-testid="text-balance-source" className="font-mono-game text-xs leading-5 text-slate-400">
              {hasBankStartingMoney
                ? "Your bank balances set the starting-money total."
                : "No positive bank balances yet. Tracker's manual start-money field is available."}
            </p>
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-mono-game text-[10px] tracking-[0.2em] text-slate-500">YOUR LINEUP</p>
                <h2 className="mt-1 font-orbitron text-sm font-bold tracking-widest text-slate-200">BANK ACCOUNTS</h2>
              </div>
              <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono-game text-[11px] text-slate-400">
                {accounts.length} ACTIVE
              </span>
            </div>

            {feedback && (
              <p data-testid="status-account-feedback" role="status" className="rounded-lg border border-green-400/20 bg-green-400/[0.06] px-4 py-3 font-mono-game text-xs text-green-300">
                {feedback}
              </p>
            )}

            {accounts.length === 0 ? (
              <div data-testid="empty-accounts" className="relative overflow-hidden rounded-xl border border-dashed border-green-400/25 bg-[#101713]/80 px-6 py-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-green-400/20 bg-green-400/[0.06] text-green-300">
                  <Landmark className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-orbitron text-sm font-bold tracking-wide text-slate-200">No accounts on the board</h3>
                <p className="mx-auto mt-2 max-w-sm font-mono-game text-xs leading-5 text-slate-500">
                  Add a bank balance to set your starting-money total and give your quest a baseline.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {accounts.map((account, index) => (
                  <article
                    key={account.id}
                    data-testid={`card-account-${account.id}`}
                    className="relative overflow-hidden rounded-xl border border-white/10 bg-[#101713] p-4 transition-colors hover:border-green-400/25 sm:p-5"
                  >
                    <div className="absolute left-0 top-0 h-full w-[2px] bg-gradient-to-b from-green-300/70 via-green-500/20 to-transparent" />
                    {editingId === account.id ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <p className="font-orbitron text-[10px] tracking-[0.16em] text-green-300">EDIT ACCOUNT</p>
                          <button type="button" data-testid={`button-cancel-edit-${account.id}`} onClick={() => setEditingId(null)} aria-label={`Cancel editing ${account.name}`} className="rounded p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-200">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="game-label" htmlFor={`edit-account-name-${account.id}`}>Account name</label>
                            <input id={`edit-account-name-${account.id}`} data-testid={`input-edit-account-name-${account.id}`} className="game-input" value={editDraft.name} onChange={(event) => setEditDraft({ ...editDraft, name: event.target.value })} aria-invalid={Boolean(editErrors.name)} aria-describedby={editErrors.name ? `edit-name-error-${account.id}` : undefined} />
                            {editErrors.name && <p id={`edit-name-error-${account.id}`} className="mt-1 font-mono-game text-xs text-red-300" role="alert">{editErrors.name}</p>}
                          </div>
                          <div>
                            <label className="game-label" htmlFor={`edit-account-balance-${account.id}`}>Starting balance (₹)</label>
                            <input id={`edit-account-balance-${account.id}`} data-testid={`input-edit-account-balance-${account.id}`} className="game-input" type="number" min="0" step="0.01" value={editDraft.openingBalance} onChange={(event) => setEditDraft({ ...editDraft, openingBalance: event.target.value })} aria-invalid={Boolean(editErrors.openingBalance)} aria-describedby={editErrors.openingBalance ? `edit-balance-error-${account.id}` : undefined} />
                            {editErrors.openingBalance && <p id={`edit-balance-error-${account.id}`} className="mt-1 font-mono-game text-xs text-red-300" role="alert">{editErrors.openingBalance}</p>}
                          </div>
                        </div>
                        <button type="button" data-testid={`button-save-account-${account.id}`} onClick={() => saveEdit(account.id)} className="btn-game btn-primary-game flex w-full items-center justify-center gap-2 sm:ml-auto sm:w-auto sm:px-5">
                          <Check className="h-4 w-4" /> SAVE CHANGES
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-green-400/15 bg-green-400/[0.06] text-green-300">
                            <Landmark className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono-game text-[10px] tracking-[0.16em] text-slate-500">ACCOUNT {String(index + 1).padStart(2, "0")}</p>
                            <h3 data-testid={`text-account-name-${account.id}`} className="mt-1 truncate font-orbitron text-sm font-bold text-slate-100">{account.name}</h3>
                            <p className="mt-1 flex items-center gap-1 font-mono-game text-[11px] text-slate-500">
                              Opening {formatMoney(account.openingBalance)}
                              {account.activity !== 0 && <span className={account.activity > 0 ? "text-green-400" : "text-red-300"}>· {account.activity > 0 ? "+" : "−"}{formatMoney(account.activity)}</span>}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-white/[0.06] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                          <div className="sm:text-right">
                            <p className="font-mono-game text-[9px] tracking-[0.16em] text-slate-500">AVAILABLE</p>
                            <p data-testid={`text-account-balance-${account.id}`} className={`mt-1 font-orbitron text-lg font-bold ${account.available < 0 ? "text-red-300" : "text-green-300"}`}>
                              {account.available < 0 ? "−" : ""}{formatMoney(account.available)}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <button type="button" data-testid={`button-edit-account-${account.id}`} onClick={() => beginEdit(account)} aria-label={`Edit ${account.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:border-green-400/30 hover:bg-green-400/[0.07] hover:text-green-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button type="button" data-testid={`button-delete-account-${account.id}`} onClick={() => removeAccount(account.id, account.name)} aria-label={`Remove ${account.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-500 transition hover:border-red-400/30 hover:bg-red-400/[0.07] hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <section className="rounded-xl border border-green-400/20 bg-[#101713] p-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-400/10 text-green-300">
                  <Plus className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-orbitron text-xs font-bold tracking-widest text-slate-100">ADD ACCOUNT</p>
                  <p className="font-mono-game text-[10px] text-slate-500">Set a starting balance</p>
                </div>
              </div>
              <form data-testid="form-add-account" onSubmit={handleAdd} noValidate className="mt-5 space-y-4">
                <div>
                  <label className="game-label" htmlFor="new-account-name">Account name</label>
                  <input id="new-account-name" data-testid="input-new-account-name" className="game-input" placeholder="Everyday checking" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "new-account-name-error" : undefined} />
                  {errors.name && <p id="new-account-name-error" data-testid="error-new-account-name" className="mt-1 font-mono-game text-xs text-red-300" role="alert">{errors.name}</p>}
                </div>
                <div>
                  <label className="game-label" htmlFor="new-account-balance">Starting balance (₹)</label>
                  <input id="new-account-balance" data-testid="input-new-account-balance" className="game-input" type="number" min="0" step="0.01" placeholder="0.00" value={draft.openingBalance} onChange={(event) => setDraft({ ...draft, openingBalance: event.target.value })} aria-invalid={Boolean(errors.openingBalance)} aria-describedby={errors.openingBalance ? "new-account-balance-error" : undefined} />
                  {errors.openingBalance && <p id="new-account-balance-error" data-testid="error-new-account-balance" className="mt-1 font-mono-game text-xs text-red-300" role="alert">{errors.openingBalance}</p>}
                </div>
                <button type="submit" data-testid="button-add-account" className="btn-game btn-primary-game flex w-full items-center justify-center gap-2">
                  <Plus className="h-4 w-4" /> ADD TO LINEUP
                </button>
              </form>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#0d1310] p-5">
              <div className="flex items-center gap-2 text-green-300">
                <CircleHelp className="h-4 w-4" />
                <h2 className="font-orbitron text-[10px] font-bold tracking-[0.15em]">HOW BALANCES WORK</h2>
              </div>
              <p data-testid="text-manual-tracking-note" className="mt-3 font-mono-game text-xs leading-5 text-slate-400">
                Expense Quest does not connect to your bank. Enter balances yourself; assigned gains add to an account and spending subtracts from it. Data stays in this browser.
              </p>
              <div className="mt-4 space-y-2 border-t border-white/[0.07] pt-3">
                <p className="flex items-center gap-2 font-mono-game text-[11px] text-slate-500">
                  <ArrowUpRight className="h-3.5 w-3.5 text-green-400" /> Gained entries increase balance
                </p>
                <p className="flex items-center gap-2 font-mono-game text-[11px] text-slate-500">
                  <ArrowDownRight className="h-3.5 w-3.5 text-red-300" /> Lost entries decrease balance
                </p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
