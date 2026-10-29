import { useState, useEffect, useRef, useMemo } from "react";
import { useExpenseStore } from "@/hooks/useExpenseStore";
import { BarChart3 } from "lucide-react";

type Tab = "daily" | "weekly" | "monthly";

interface ChartData {
  label: string;
  value: number;
}

function getWeekLabel(dateStr: string): string {
  const d = new Date(dateStr);
  // Get Monday of the week
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().slice(0, 10);
}

function getMonthLabel(dateStr: string): string {
  return dateStr.slice(0, 7);
}

function aggregateData(
  entries: ReturnType<typeof useExpenseStore>["store"]["entries"],
  tab: Tab
): ChartData[] {
  const map: Record<string, number> = {};

  for (const entry of entries) {
    if (entry.type !== "lost") continue;
    let key: string;
    if (tab === "daily") key = entry.date;
    else if (tab === "weekly") key = getWeekLabel(entry.date);
    else key = getMonthLabel(entry.date);

    map[key] = (map[key] || 0) + entry.amount;
  }

  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => ({ label, value }));
}

function formatLabel(label: string, tab: Tab): string {
  if (tab === "daily") {
    const d = new Date(label + "T00:00:00");
    return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
  }
  if (tab === "weekly") {
    const d = new Date(label + "T00:00:00");
    return `W${d.toLocaleDateString("en-IN", { month: "short", day: "numeric" })}`;
  }
  const [year, month] = label.split("-");
  const d = new Date(parseInt(year), parseInt(month) - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

export default function Analytics() {
  const { store } = useExpenseStore();
  const [tab, setTab] = useState<Tab>("daily");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<unknown>(null);

  const data = aggregateData(store.entries, tab);
  const accountActivity = useMemo(() => {
    const grouped = new Map<string, { spent: number; received: number }>();
    for (const entry of store.entries) {
      const name = entry.accountName ?? "Manual / unassigned";
      const totals = grouped.get(name) ?? { spent: 0, received: 0 };
      if (entry.type === "lost") totals.spent += entry.amount;
      else totals.received += entry.amount;
      grouped.set(name, totals);
    }
    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [store.entries]);

  const totalSpent = data.reduce((s, d) => s + d.value, 0);
  const avgSpent = data.length > 0 ? totalSpent / data.length : 0;
  const maxSpent = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;

  useEffect(() => {
    let chartJs: typeof import("chart.js") | null = null;

    async function loadChart() {
      if (!canvasRef.current) return;

      const ChartModule = await import("chart.js");
      ChartModule.Chart.register(
        ChartModule.BarController,
        ChartModule.CategoryScale,
        ChartModule.LinearScale,
        ChartModule.BarElement,
        ChartModule.Title,
        ChartModule.Tooltip,
        ChartModule.Legend
      );
      chartJs = ChartModule;

      // Destroy existing chart
      if (chartInstanceRef.current) {
        (chartInstanceRef.current as { destroy: () => void }).destroy();
        chartInstanceRef.current = null;
      }

      if (data.length === 0) return;

      const ctx = canvasRef.current.getContext("2d");
      if (!ctx) return;

      const labels = data.map((d) => formatLabel(d.label, tab));
      const values = data.map((d) => d.value);

      chartInstanceRef.current = new ChartModule.Chart(ctx, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Spending (₹)",
              data: values,
              backgroundColor: "rgba(239, 68, 68, 0.7)",
              borderColor: "rgba(239, 68, 68, 1)",
              borderWidth: 1,
              borderRadius: 4,
              borderSkipped: false,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: {
                color: "rgba(255,255,255,0.6)",
                font: {
                  family: "'Share Tech Mono', monospace",
                  size: 12,
                },
              },
            },
            tooltip: {
              backgroundColor: "rgba(15, 20, 30, 0.95)",
              borderColor: "rgba(239, 68, 68, 0.4)",
              borderWidth: 1,
              titleColor: "rgba(255,255,255,0.8)",
              bodyColor: "rgba(239, 68, 68, 0.9)",
              titleFont: {
                family: "'Orbitron', sans-serif",
                size: 11,
              },
              bodyFont: {
                family: "'Share Tech Mono', monospace",
                size: 13,
              },
              callbacks: {
                label: (ctx) =>
                  `  ₹${Number(ctx.parsed.y ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`,
              },
            },
          },
          scales: {
            x: {
              grid: {
                color: "rgba(255,255,255,0.04)",
              },
              ticks: {
                color: "rgba(255,255,255,0.5)",
                font: {
                  family: "'Share Tech Mono', monospace",
                  size: 11,
                },
              },
            },
            y: {
              grid: {
                color: "rgba(255,255,255,0.06)",
              },
              ticks: {
                color: "rgba(255,255,255,0.5)",
                font: {
                  family: "'Share Tech Mono', monospace",
                  size: 11,
                },
                callback: (v) =>
                  `₹${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`,
              },
            },
          },
        },
      });
    }

    loadChart();

    return () => {
      if (chartInstanceRef.current) {
        (chartInstanceRef.current as { destroy: () => void }).destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [data, tab]);

  function fmt(n: number) {
    return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 max-w-5xl mx-auto space-y-5 pb-28 md:pb-6">
      {/* Header */}
      <div className="flex items-center gap-3 pt-2">
        <BarChart3 className="w-6 h-6 text-red-400" />
        <div>
          <h1 className="font-orbitron text-2xl font-black text-white tracking-wider">
            SPENDING<span className="text-red-400"> ANALYTICS</span>
          </h1>
          <p className="font-mono-game text-xs text-muted-foreground mt-0.5 tracking-widest">
            DAMAGE REPORT SYSTEM
          </p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="stat-card red">
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            TOTAL DAMAGE
          </p>
          <p className="font-orbitron text-xl font-black mt-1 text-red-400">
            {fmt(totalSpent)}
          </p>
        </div>
        <div className="stat-card yellow">
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            AVG PER {tab === "daily" ? "DAY" : tab === "weekly" ? "WEEK" : "MONTH"}
          </p>
          <p className="font-orbitron text-xl font-black mt-1 text-yellow-400">
            {fmt(avgSpent)}
          </p>
        </div>
        <div className="stat-card red">
          <p className="font-orbitron text-xs text-muted-foreground tracking-widest">
            PEAK DAMAGE
          </p>
          <p className="font-orbitron text-xl font-black mt-1 text-red-400">
            {fmt(maxSpent)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="section-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-orbitron text-sm font-bold tracking-widest text-muted-foreground">
            SPENDING BREAKDOWN
          </h2>
          <div className="flex gap-2">
            {(["daily", "weekly", "monthly"] as Tab[]).map((t) => (
              <button
                key={t}
                data-testid={`tab-${t}`}
                className={`analytics-tab ${tab === t ? "active" : ""}`}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {data.length === 0 ? (
          <div className="text-center py-12">
            <BarChart3 className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-20" />
            <p className="font-orbitron text-sm tracking-widest text-muted-foreground opacity-50">
              NO EXPENSE DATA YET
            </p>
            <p className="font-mono-game text-xs mt-2 text-muted-foreground opacity-30">
              Add some expenses on the Tracker page to see analytics
            </p>
          </div>
        ) : (
          <div className="relative" style={{ height: "clamp(200px, 40vw, 320px)" }}>
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>

      {/* Data Table */}
      {data.length > 0 && (
        <div className="section-card space-y-3">
          <h2 className="font-orbitron text-sm font-bold tracking-widest text-muted-foreground">
            DATA TABLE
          </h2>
          <div className="overflow-x-auto overflow-y-auto max-h-64">
            <table className="text-sm" style={{ minWidth: "280px", width: "100%" }}>
              <thead>
                <tr className="border-b border-border">
                  <th className="font-orbitron text-xs text-muted-foreground tracking-widest py-2 px-2 md:px-3 text-left whitespace-nowrap">
                    {tab === "daily" ? "DATE" : tab === "weekly" ? "WEEK" : "MONTH"}
                  </th>
                  <th className="font-orbitron text-xs text-muted-foreground tracking-widest py-2 px-2 md:px-3 text-right whitespace-nowrap">
                    SPENT
                  </th>
                  <th className="font-orbitron text-xs text-muted-foreground tracking-widest py-2 px-2 md:px-3 text-right whitespace-nowrap">
                    VS AVG
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...data].reverse().map((d, idx) => {
                  const vsAvg = avgSpent > 0 ? ((d.value - avgSpent) / avgSpent) * 100 : 0;
                  return (
                    <tr
                      key={d.label}
                      data-testid={`analytics-row-${idx}`}
                      className="border-b border-border/30 hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="font-mono-game text-xs md:text-sm text-muted-foreground py-2.5 px-2 md:px-3 whitespace-nowrap">
                        {formatLabel(d.label, tab)}
                      </td>
                      <td className="font-mono-game text-xs md:text-sm text-red-400 py-2.5 px-2 md:px-3 text-right font-bold whitespace-nowrap">
                        {fmt(d.value)}
                      </td>
                      <td className={`font-mono-game text-xs py-2.5 px-2 md:px-3 text-right whitespace-nowrap ${vsAvg > 0 ? "text-red-400" : "text-green-400"}`}>
                        {vsAvg > 0 ? "+" : ""}{vsAvg.toFixed(0)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {accountActivity.length > 0 && (
        <div className="section-card space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-orbitron text-sm font-bold tracking-widest text-muted-foreground">
              ACCOUNT ACTIVITY
            </h2>
            <span className="font-mono-game text-xs text-muted-foreground">
              By selected account
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["ACCOUNT", "SPENT", "RECEIVED"].map((heading) => (
                    <th
                      key={heading}
                      className="py-2 px-2 text-left font-orbitron text-[10px] tracking-widest text-muted-foreground"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accountActivity.map(([name, totals]) => (
                  <tr key={name} className="border-b border-border/30">
                    <td className="py-2.5 px-2 font-mono-game text-xs text-foreground">
                      {name}
                    </td>
                    <td className="py-2.5 px-2 font-mono-game text-xs font-bold text-red-400">
                      {fmt(totals.spent)}
                    </td>
                    <td className="py-2.5 px-2 font-mono-game text-xs font-bold text-green-400">
                      {fmt(totals.received)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
