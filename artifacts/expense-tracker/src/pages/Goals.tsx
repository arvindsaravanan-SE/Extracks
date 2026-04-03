import { useState, useEffect } from "react";
import { useExpenseStore } from "@/hooks/useExpenseStore";
import { Target, Flame, Calendar, TrendingUp, AlertTriangle, Trophy } from "lucide-react";

const GOAL_KEY = "expense_tracker_goal";
const DAILY_LIMIT_KEY = "expense_tracker_daily_limit";

function loadGoal(): number {
  try {
    const raw = localStorage.getItem(GOAL_KEY);
    if (raw) return parseFloat(raw) || 0;
  } catch { /* ignore */ }
  return 0;
}

function loadDailyLimit(): number {
  try {
    const raw = localStorage.getItem(DAILY_LIMIT_KEY);
    if (raw) return parseFloat(raw) || 500;
  } catch { /* ignore */ }
  return 500;
}

function currentMonthPrefix(): string {
  return new Date().toISOString().slice(0, 7); // "YYYY-MM"
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function isLastDayOfMonth(): boolean {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  return tomorrow.getMonth() !== today.getMonth();
}

export default function Goals() {
  const { store, streak } = useExpenseStore();
  const [savingsGoal, setSavingsGoalState] = useState<number>(loadGoal);
  const [goalInput, setGoalInput] = useState(
    loadGoal() > 0 ? loadGoal().toString() : ""
  );
  const [dailyLimit, setDailyLimitState] = useState<number>(loadDailyLimit);
  const [limitInput, setLimitInput] = useState(loadDailyLimit().toString());

  useEffect(() => {
    localStorage.setItem(GOAL_KEY, savingsGoal.toString());
  }, [savingsGoal]);

  useEffect(() => {
    localStorage.setItem(DAILY_LIMIT_KEY, dailyLimit.toString());
  }, [dailyLimit]);

  function handleSetGoal() {
    const val = parseFloat(goalInput);
    if (!isNaN(val) && val > 0) {
      setSavingsGoalState(val);
    }
  }

  function handleSetLimit() {
    const val = parseFloat(limitInput);
    if (!isNaN(val) && val > 0) {
      setDailyLimitState(val);
    }
  }

  const monthPrefix = currentMonthPrefix();
  const today = todayStr();

  // Current month entries only
  const monthEntries = store.entries.filter((e) =>
    e.date.startsWith(monthPrefix)
  );

  // Monthly savings = starting money + total gained this month - total lost this month
  const monthGained =
    store.startingMoney +
    monthEntries
      .filter((e) => e.type === "gained")
      .reduce((s, e) => s + e.amount, 0);
  const monthLost = monthEntries
    .filter((e) => e.type === "lost")
    .reduce((s, e) => s + e.amount, 0);
  const monthlySavings = monthGained - monthLost;

  // No Spend Days: days in current month where total lost = 0
  const dailySpendMap: Record<string, number> = {};
  for (const e of monthEntries) {
    if (e.type === "lost") {
      dailySpendMap[e.date] = (dailySpendMap[e.date] || 0) + e.amount;
    }
  }

  // All distinct days that appear in current month entries
  const monthDays = [...new Set(monthEntries.map((e) => e.date))];
  const noSpendDays = monthDays.filter(
    (d) => (dailySpendMap[d] || 0) === 0
  ).length;

  // Today's total spent
  const todaySpent = store.entries
    .filter((e) => e.date === today && e.type === "lost")
    .reduce((s, e) => s + e.amount, 0);
  const dailyLimitExceeded = todaySpent > dailyLimit;

  // Goal progress
  const progressPercent =
    savingsGoal > 0
      ? Math.min(100, Math.max(0, (monthlySavings / savingsGoal) * 100))
      : 0;
  const remaining =
    savingsGoal > 0 ? Math.max(0, savingsGoal - monthlySavings) : 0;
  const lastDay = isLastDayOfMonth();
  const goalReached = savingsGoal > 0 && monthlySavings >= savingsGoal && lastDay;
  const goalNotReached = savingsGoal > 0 && monthlySavings < savingsGoal && lastDay;
  const isOverspending = monthlySavings < 0;

  function fmt(n: number) {
    return `₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  }

  function getMotivation(): string {
    if (isOverspending) return "⚠️ You're spending more than you're earning this month.";
    if (savingsGoal <= 0) return "Set a monthly goal above to begin your savings quest!";
    if (progressPercent >= 100) return "🏆 Monthly goal smashed! You're a savings champion!";
    if (progressPercent >= 75) return "⚡ Almost there! One final push this month!";
    if (progressPercent >= 50) return "🔥 Past the halfway mark — keep going!";
    if (progressPercent >= 25) return "💪 Good progress! Every rupee counts!";
    return "🎯 Stay focused, spend less this month!";
  }

  const progressColor =
    isOverspending
      ? "health-red"
      : progressPercent >= 70
      ? "health-green"
      : progressPercent >= 40
      ? "health-yellow"
      : "health-red";

  const glowColor =
    isOverspending
      ? "glow-red"
      : progressPercent >= 70
      ? "glow-green"
      : progressPercent >= 40
      ? "glow-yellow"
      : "glow-red";

  const monthLabel = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 max-w-5xl mx-auto space-y-5 pb-28 md:pb-6">
      <div className="scan-line" />

      <div className="pt-2">
        <h1 className="header-title font-orbitron text-2xl font-black text-white tracking-wider">
          SAVINGS<span className="text-primary"> QUEST</span>
        </h1>
        <p className="font-mono-game text-xs text-muted-foreground mt-0.5 tracking-widest">
          {monthLabel.toUpperCase()} · MONTHLY GOALS
        </p>
      </div>

      {/* Daily Limit Warning */}
      {dailyLimitExceeded && (
        <div className="goals-warning-box flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="font-orbitron text-sm font-bold text-red-400 tracking-widest">
              ⚠️ DAILY LIMIT EXCEEDED
            </p>
            <p className="font-mono-game text-xs text-red-300/80 mt-0.5">
              You've spent {fmt(todaySpent)} today — your limit is {fmt(dailyLimit)}
            </p>
          </div>
        </div>
      )}

      {/* Month-end: Goal Reached */}
      {goalReached && (
        <div className="achievement-banner flex items-center gap-3">
          <span className="text-2xl">🏆</span>
          <div>
            <p className="font-orbitron text-sm font-bold text-yellow-400">
              MONTHLY GOAL REACHED!
            </p>
            <p className="font-mono-game text-xs text-yellow-300/80">
              Saved {fmt(monthlySavings)} this month — target was {fmt(savingsGoal)}!
            </p>
          </div>
        </div>
      )}

      {/* Month-end: Goal Not Reached */}
      {goalNotReached && (
        <div className="goals-danger-box flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="font-orbitron text-sm font-bold text-red-400 tracking-widest">
              MONTHLY GOAL NOT REACHED
            </p>
            <p className="font-mono-game text-xs text-red-300/80 mt-0.5">
              Saved {fmt(monthlySavings)} — fell short of {fmt(savingsGoal)} by {fmt(remaining)}
            </p>
          </div>
        </div>
      )}

      {/* Overspending Warning */}
      {isOverspending && !goalReached && (
        <div className="goals-danger-box flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="font-orbitron text-sm font-bold text-red-400 tracking-widest">
              ⚠️ OVERSPENDING
            </p>
            <p className="font-mono-game text-xs text-red-300/80 mt-0.5">
              You've spent {fmt(Math.abs(monthlySavings))} more than you've earned this month.
            </p>
          </div>
        </div>
      )}

      {/* Monthly Savings Goal Input */}
      <div className="section-card space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h2 className="font-orbitron text-sm font-bold tracking-widest">
            MONTHLY SAVINGS GOAL
          </h2>
        </div>
        <div className="flex gap-3">
          <input
            type="number"
            className="game-input flex-1"
            placeholder="Enter monthly target (₹)"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            onBlur={handleSetGoal}
            onKeyDown={(e) => e.key === "Enter" && handleSetGoal()}
            min="0"
          />
          <button
            className="btn-game btn-primary-game px-6 shrink-0"
            onClick={handleSetGoal}
          >
            SET
          </button>
        </div>

        {/* Stats row */}
        <div className="flex flex-wrap gap-4 pt-1">
          <div>
            <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
              GAINED THIS MONTH
            </p>
            <p className="font-mono-game text-sm text-green-400 font-bold mt-0.5">
              {fmt(monthGained)}
            </p>
          </div>
          <div>
            <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
              LOST THIS MONTH
            </p>
            <p className="font-mono-game text-sm text-red-400 font-bold mt-0.5">
              {fmt(monthLost)}
            </p>
          </div>
          <div>
            <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
              NET SAVINGS
            </p>
            <p
              className={`font-mono-game text-sm font-bold mt-0.5 ${
                monthlySavings >= 0 ? "text-primary" : "text-red-400"
              }`}
            >
              {monthlySavings < 0 ? "-" : ""}{fmt(monthlySavings)}
            </p>
          </div>
          {savingsGoal > 0 && remaining > 0 && (
            <div>
              <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
                REMAINING
              </p>
              <p className="font-mono-game text-sm text-yellow-400 font-bold mt-0.5">
                {fmt(remaining)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Daily Spending Limit Input */}
      <div className="section-card space-y-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <h2 className="font-orbitron text-sm font-bold tracking-widest">
            DAILY SPENDING LIMIT
          </h2>
        </div>
        <div className="flex gap-3">
          <input
            type="number"
            className="game-input flex-1"
            placeholder="Enter daily limit (₹)"
            value={limitInput}
            onChange={(e) => setLimitInput(e.target.value)}
            onBlur={handleSetLimit}
            onKeyDown={(e) => e.key === "Enter" && handleSetLimit()}
            min="0"
          />
          <button
            className="btn-game btn-danger-game px-6 shrink-0"
            onClick={handleSetLimit}
          >
            SET
          </button>
        </div>
        <p className="font-mono-game text-xs text-muted-foreground">
          Current limit: <span className="text-red-400 font-bold">{fmt(dailyLimit)}</span> / day
          {dailyLimitExceeded
            ? <span className="text-red-400"> · ⚠️ Exceeded today ({fmt(todaySpent)} spent)</span>
            : todaySpent > 0
            ? <span className="text-green-400"> · ✓ On track today ({fmt(todaySpent)} spent)</span>
            : null}
        </p>
      </div>

      {/* Progress Bar — always show if goal set */}
      {savingsGoal > 0 && (
        <div className="section-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h2 className="font-orbitron text-sm font-bold tracking-widest">
                GOAL PROGRESS
              </h2>
            </div>
            <span
              className={`font-orbitron text-sm font-bold ${
                isOverspending ? "text-red-400" : "text-primary"
              }`}
            >
              {isOverspending ? "–" : `${Math.round(progressPercent)}%`}
            </span>
          </div>

          <div className={`health-bar-track ${glowColor}`}>
            <div
              className={`health-bar-fill ${progressColor}`}
              style={{
                width: isOverspending ? "100%" : `${progressPercent}%`,
              }}
            />
          </div>

          <div className="flex justify-between">
            <span className="font-mono-game text-xs text-muted-foreground">₹0</span>
            <span className="font-mono-game text-xs text-primary">
              {fmt(savingsGoal)}
            </span>
          </div>

          <div className="goal-motivation-box">
            <p className="font-mono-game text-sm text-center text-foreground/90">
              {getMotivation()}
            </p>
          </div>
        </div>
      )}

      {/* Stats: No Spend Days + Streak */}
      <div className="grid grid-cols-2 gap-3">
        <div className="stat-card green">
          <Calendar className="w-4 h-4 text-green-400/60 mb-2" />
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            NO SPEND DAYS
          </p>
          <p className="font-orbitron text-3xl font-black text-green-400 mt-1">
            {noSpendDays}
          </p>
          <p className="font-mono-game text-xs text-muted-foreground mt-1">
            this month
          </p>
        </div>

        <div className="stat-card yellow">
          <Flame className="w-4 h-4 text-orange-400/60 mb-2" />
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            DAILY STREAK
          </p>
          <p className="font-orbitron text-3xl font-black text-orange-400 mt-1">
            {streak}
          </p>
          <p className="font-mono-game text-xs text-muted-foreground mt-1">
            days under ₹500
          </p>
        </div>
      </div>

      {/* No Spend Day Unlocked badge — show as soon as at least 1 no spend day */}
      {noSpendDays >= 1 && (
        <div className="achievement-banner flex items-center gap-3">
          <span className="text-2xl">🏆</span>
          <div>
            <p className="font-orbitron text-sm font-bold text-yellow-400">
              NO SPEND DAY UNLOCKED
            </p>
            <p className="font-mono-game text-xs text-yellow-300/80">
              {noSpendDays} {noSpendDays === 1 ? "day" : "days"} this month with zero spending!
            </p>
          </div>
        </div>
      )}

      {/* Tip toward next milestone */}
      {noSpendDays === 0 && monthEntries.length > 0 && (
        <div className="goal-tip-box">
          <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
          <p className="font-mono-game text-xs text-yellow-300/80">
            Log a day with no spending to unlock the No Spend Day badge!
          </p>
        </div>
      )}

      {store.entries.length === 0 && (
        <div className="text-center py-10 text-muted-foreground">
          <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="font-orbitron text-sm tracking-widest opacity-50">
            NO DATA YET
          </p>
          <p className="font-mono-game text-xs mt-1 opacity-30">
            Add entries in the Tracker tab to see your stats here
          </p>
        </div>
      )}
    </div>
  );
}
