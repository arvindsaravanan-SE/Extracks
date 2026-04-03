import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Tracker from "@/pages/Tracker";
import Analytics from "@/pages/Analytics";
import Goals from "@/pages/Goals";
import { Shield, Target, BarChart3 } from "lucide-react";

const queryClient = new QueryClient();

type Page = "tracker" | "goals" | "analytics";

function App() {
  const [page, setPage] = useState<Page>("tracker");

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background">
        {/* Top Navigation — desktop only */}
        <nav className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm hidden md:block">
          <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="font-orbitron text-xs text-muted-foreground tracking-widest">
                LIVE
              </span>
            </div>
            <div className="flex gap-2">
              <button
                className={`nav-tab ${page === "tracker" ? "active" : ""}`}
                onClick={() => setPage("tracker")}
              >
                Tracker
              </button>
              <button
                className={`nav-tab ${page === "goals" ? "active" : ""}`}
                onClick={() => setPage("goals")}
              >
                Goals
              </button>
              <button
                className={`nav-tab ${page === "analytics" ? "active" : ""}`}
                onClick={() => setPage("analytics")}
              >
                Analytics
              </button>
            </div>
          </div>
        </nav>

        {/* Page Content */}
        <div>
          {page === "tracker" && <Tracker />}
          {page === "goals" && <Goals />}
          {page === "analytics" && <Analytics />}
        </div>

        {/* Bottom Navigation — mobile only */}
        <nav className="bottom-nav md:hidden">
          <button
            className={`bottom-nav-item ${page === "tracker" ? "active" : ""}`}
            onClick={() => setPage("tracker")}
          >
            <Shield size={22} />
            <span>Tracker</span>
          </button>
          <button
            className={`bottom-nav-item ${page === "goals" ? "active" : ""}`}
            onClick={() => setPage("goals")}
          >
            <Target size={22} />
            <span>Goals</span>
          </button>
          <button
            className={`bottom-nav-item ${page === "analytics" ? "active" : ""}`}
            onClick={() => setPage("analytics")}
          >
            <BarChart3 size={22} />
            <span>Analytics</span>
          </button>
        </nav>
      </div>
    </QueryClientProvider>
  );
}

export default App;
