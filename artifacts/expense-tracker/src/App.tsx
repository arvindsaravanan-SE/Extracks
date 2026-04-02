import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Tracker from "@/pages/Tracker";
import Analytics from "@/pages/Analytics";

const queryClient = new QueryClient();

type Page = "tracker" | "analytics";

function App() {
  const [page, setPage] = useState<Page>("tracker");

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background">
        {/* Navigation Bar */}
        <nav className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="font-orbitron text-xs text-muted-foreground tracking-widest">
                LIVE
              </span>
            </div>
            <div className="flex gap-2">
              <button
                data-testid="nav-tracker"
                className={`nav-tab ${page === "tracker" ? "active" : ""}`}
                onClick={() => setPage("tracker")}
              >
                Tracker
              </button>
              <button
                data-testid="nav-analytics"
                className={`nav-tab ${page === "analytics" ? "active" : ""}`}
                onClick={() => setPage("analytics")}
              >
                Analytics
              </button>
            </div>
          </div>
        </nav>

        {/* Page Content */}
        {page === "tracker" ? <Tracker /> : <Analytics />}
      </div>
    </QueryClientProvider>
  );
}

export default App;
