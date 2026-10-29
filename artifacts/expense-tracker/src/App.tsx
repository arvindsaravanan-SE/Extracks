import { useEffect, useRef, useState } from "react";
import {
  ClerkProvider,
  SignIn,
  SignUp,
  useAuth,
  useClerk,
} from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BarChart3,
  Shield,
  Target,
  WalletCards,
} from "lucide-react";
import {
  Redirect,
  Route,
  Router as WouterRouter,
  Switch,
  useLocation,
} from "wouter";
import Accounts from "@/pages/Accounts";
import Analytics from "@/pages/Analytics";
import Goals from "@/pages/Goals";
import NotFound from "@/pages/not-found";
import Tracker from "@/pages/Tracker";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY.");
}

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#22c55e",
    colorForeground: "#f1f5f9",
    colorMutedForeground: "#94a3b8",
    colorDanger: "#fb7185",
    colorBackground: "#141a20",
    colorInput: "#0d1218",
    colorInputForeground: "#f8fafc",
    colorNeutral: "#34414a",
    fontFamily: "'Inter', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox:
      "bg-[#141a20] border border-[#28323b] rounded-xl shadow-2xl w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "!text-white",
    headerSubtitle: "!text-slate-300",
    formFieldLabel: "!text-slate-300",
    formFieldInput: "!bg-[#0d1218] !text-white !border-[#34414a]",
    socialButtonsBlockButton: "!bg-[#17211c] !border !border-[#2d4235]",
    socialButtonsBlockButtonText: "!text-white",
    formButtonPrimary: "!bg-green-500 !text-black hover:!bg-green-400",
    footerActionText: "!text-slate-300",
    footerActionLink: "!text-green-400",
    dividerText: "!text-slate-400",
    dividerLine: "!bg-slate-700",
    alertText: "!text-slate-100",
    identityPreviewEditButton: "!text-green-400",
    formFieldSuccessText: "!text-green-400",
  },
};

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        previousUserId.current !== undefined &&
        previousUserId.current !== userId
      ) {
        queryClient.clear();
      }
      previousUserId.current = userId;
    });
    return unsubscribe;
  }, [addListener]);

  return null;
}

function ExpenseQuestApp() {
  const [page, setPage] = useState<
    "tracker" | "goals" | "analytics" | "accounts"
  >("tracker");

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-40 hidden border-b border-border bg-background/90 backdrop-blur-sm md:block">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            <span className="font-orbitron text-xs tracking-widest text-muted-foreground">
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
            <button
              className={`nav-tab ${page === "accounts" ? "active" : ""}`}
              onClick={() => setPage("accounts")}
            >
              Accounts
            </button>
          </div>
        </div>
      </nav>

      <div>
        {page === "tracker" && <Tracker />}
        {page === "goals" && <Goals />}
        {page === "analytics" && <Analytics />}
        {page === "accounts" && <Accounts />}
      </div>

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
        <button
          className={`bottom-nav-item ${page === "accounts" ? "active" : ""}`}
          onClick={() => setPage("accounts")}
        >
          <WalletCards size={22} />
          <span>Accounts</span>
        </button>
      </nav>
    </div>
  );
}

function HomeRoute() {
  const { isLoaded, isSignedIn } = useAuth();

  if (isLoaded && isSignedIn) {
    return <Redirect to="/tracker" />;
  }
  return <ExpenseQuestApp />;
}

function SignedInAppRoute() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="font-mono-game text-sm text-muted-foreground">
          Loading your quest…
        </p>
      </div>
    );
  }
  return isSignedIn ? <ExpenseQuestApp /> : <Redirect to="/" />;
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-10">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        forceRedirectUrl={`${basePath}/tracker`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-10">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        forceRedirectUrl={`${basePath}/tracker`}
      />
    </div>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to continue your money quest",
          },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Save your money quest to your account",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={HomeRoute} />
          <Route path="/tracker" component={SignedInAppRoute} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
