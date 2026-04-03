import { useState, useEffect } from "react";
import { useExpenseStore } from "@/hooks/useExpenseStore";
import { Target, Flame, Calendar, TrendingUp, Trophy } from "lucide-react";

const GOAL_KEY = "expense_tracker_goal";

function loadGoal(): number {
  try {
    const raw = localStorage.getItem(GOAL_KEY);
    if (raw) return parseFloat(raw) || 0;
  } catch { /* ignore */ }
  return 0;
}

export default function Goals() {
  const { store, currentBalance, streak } = useExpenseStore();
  const [savingsGoal, setSavingsGoalState] = useState<number>(loadGoal);
  const [goalInput, setGoalInput] = useState(
    loadGoal() > 0 ? loadGoal().toString() : ""
  );

  useEffect(() => {
    localStorage.setItem(GOAL_KEY, savingsGoal.toString());
  }, [savingsGoal]);

  function handleSetGoal() {
    const val = parseFloat(goalInput);
    if (!isNaN(val) && val > 0) {
      setSavingsGoalState(val);
    }
  }

  const noSpendDays = (() => {
    if (store.entries.length === 0) return 0;
    const spendDates = new Set(
      store.entries.filter((e) => e.type === "lost").map((e) => e.date)
    );
    const allDates = [...new Set(store.entries.map((e) => e.date))];
    return allDates.filter((d) => !spendDates.has(d)).length;
  })();

  const savings = currentBalance - store.startingMoney;
  const progressPercent =
    savingsGoal > 0
      ? Math.min(100, Math.max(0, (savings / savingsGoal) * 100))
      : 0;
  const remaining = savingsGoal > 0 ? Math.max(0, savingsGoal - savings) : 0;
  const goalReached = savingsGoal > 0 && savings >= savingsGoal;

  function fmt(n: number) {
    return `₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  }

  function getMotivation(): string {
    if (savingsGoal <= 0) return "Set a goal above to begin your savings quest!";
    if (progressPercent >= 100) return "🏆 Goal smashed! You are a true savings champion!";
    if (progressPercent >= 75) return "⚡ Almost there! One final push!";
    if (progressPercent >= 50) return "🔥 Past the halfway mark — don't stop now!";
    if (progressPercent >= 25) return "💪 Good progress! Every rupee counts!";
    return "🎯 Quest started. Stay focused, spend less!";
  }

  const progressColor =
    progressPercent >= 70
      ? "health-green"
      : progressPercent >= 40
      ? "health-yellow"
      : "health-red";

  const glowColor =
    progressPercent >= 70
      ? "glow-green"
      : progressPercent >= 40
      ? "glow-yellow"
      : "glow-red";

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 max-w-5xl mx-auto space-y-5 pb-28 md:pb-6">
      <div className="scan-line" />

      <div className="pt-2">
        <h1 className="header-title font-orbitron text-2xl font-black text-white tracking-wider">
          SAVINGS<span className="text-primary"> QUEST</span>
        </h1>
        <p className="font-mono-game text-xs text-muted-foreground mt-0.5 tracking-widest">
          SET GOALS · TRACK PROGRESS · WIN
        </p>
      </div>

      {goalReached && (
        <div className="achievement-banner flex items-center gap-3">
          <span className="text-2xl">🏆</span>
          <div>
            <p className="font-orbitron text-sm font-bold text-yellow-400">
              SAVINGS GOAL REACHED!
            </p>
            <p className="font-mono-game text-xs text-yellow-300/80">
              You saved {fmt(savings)} — target was {fmt(savingsGoal)}!
            </p>
          </div>
        </div>
      )}

      <div className="section-card space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h2 className="font-orbitron text-sm font-bold tracking-widest">
            SAVINGS GOAL
          </h2>
        </div>
        <div className="flex gap-3">
          <input
            type="number"
            className="game-input flex-1"
            placeholder="Enter target amount (₹)"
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
        {savingsGoal > 0 && (
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
                TARGET
              </p>
              <p className="font-mono-game text-sm text-primary font-bold mt-0.5">
                {fmt(savingsGoal)}
              </p>
            </div>
            <div>
              <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
                SAVED SO FAR
              </p>
              <p
                className={`font-mono-game text-sm font-bold mt-0.5 ${savings >= 0 ? "text-green-400" : "text-red-400"}`}
              >
                {savings >= 0 ? "" : "-"}
                {fmt(savings)}
              </p>
            </div>
            {remaining > 0 && (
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
        )}
      </div>

      {savingsGoal > 0 && (
        <div className="section-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h2 className="font-orbitron text-sm font-bold tracking-widest">
                GOAL PROGRESS
              </h2>
            </div>
            <span className="font-orbitron text-sm text-primary font-bold">
              {Math.round(progressPercent)}%
            </span>
          </div>

          <div className={`health-bar-track ${glowColor}`}>
            <div
              className={`health-bar-fill ${progressColor}`}
              style={{ width: `${progressPercent}%` }}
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
            {noSpendDays === 1 ? "day" : "days"} at ₹0 spent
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

      {noSpendDays >= 7 && (
        <div className="achievement-banner flex items-center gap-3">
          <span className="text-2xl">🌟</span>
          <div>
            <p className="font-orbitron text-sm font-bold text-yellow-400">
              NO SPEND HERO
            </p>
            <p className="font-mono-game text-xs text-yellow-300/80">
              {noSpendDays} days with zero spending logged!
            </p>
          </div>
        </div>
      )}

      {noSpendDays >= 3 && noSpendDays < 7 && (
        <div className="goal-tip-box">
          <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
          <p className="font-mono-game text-xs text-yellow-300/80">
            {7 - noSpendDays} more no-spend {7 - noSpendDays === 1 ? "day" : "days"} to unlock the No Spend Hero badge!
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
