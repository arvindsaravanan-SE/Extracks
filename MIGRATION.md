# Moving off Replit: deploy guide

This branch (`migrate/off-replit`) makes the app build and run outside Replit.
`main` and the live Replit site are untouched. Replit keeps working from this
code too, because Replit-only plugins now load only when `REPL_ID` is present.

## What changed

- `artifacts/expense-tracker/vite.config.ts`: `PORT` defaults to 5173 and
  `BASE_PATH` defaults to `/`. Replit dev plugins load only on Replit.
- `vercel.json`: install/build/output settings and a single-page-app rewrite.
- `.gitignore`: now ignores `.env` files and `.vercel`.
- `.env.example`: names of the environment variables (no values).

No UI, feature, or storage code changed.

## What is deployed

Only the frontend (`artifacts/expense-tracker`). The API server has just a
health check and is not needed. All data is stored in the user's browser
(localStorage), so there is no database to move.

## 1. Deploy to Vercel

1. Sign in at vercel.com with GitHub and choose **Add New -> Project**.
2. Import the `Extracks` repository.
3. Set **Production Branch** to `main` and test on the Preview URL first. Vercel
   builds every branch (including `migrate/off-replit`) as a Preview.
4. Leave the build settings alone; `vercel.json` provides them. If Vercel asks
   for a Node.js version, choose 22.x or 24.x (Vite 7 needs 20.19+).
5. Add the environment variable below, then deploy.

| Name | Where to get it |
|------|-----------------|
| `VITE_CLERK_PUBLISHABLE_KEY` | Your own Clerk app (step 2) |

Do not set `VITE_CLERK_PROXY_URL` on Vercel.

## 2. Create your own Clerk app

The current sign-in runs on a Clerk instance managed by Replit, which you
cannot access outside Replit. Create your own:

1. Sign up at clerk.com and create an application.
2. Enable **Google** and **Email** sign-in.
3. Copy the **Publishable key** into Vercel as `VITE_CLERK_PUBLISHABLE_KEY`.
4. Redeploy (Vite reads the key at build time).

Two options, depending on your domain:

- **Own domain (recommended):** Clerk's production mode needs a domain you own
  (verify this in Clerk's current docs). Add the domain in Vercel and Clerk, and
  use the `pk_live_` key. For Google in production, Clerk will ask you to create
  your own Google OAuth client and add Clerk's redirect URI to it.
- **No domain yet:** use Clerk's development instance (`pk_test_` key) on the
  `*.vercel.app` address. It works for testing but shows a development banner
  and is not meant for real users.

Existing Replit accounts do not carry over. With no users holding data, nothing
is lost.

## 3. Median.co Android wrapper

1. In the Median dashboard, change the app URL to the new site address.
2. Allow these hosts to open inside the app: your site, your Clerk domain
   (shown in the Clerk dashboard), and `accounts.google.com`.
3. Google blocks sign-in inside plain embedded webviews, which is the likely
   cause of the "not redirected after sign-in" problem. Use Median's Google
   sign-in or external-browser option, and make sure the return URL goes back
   to your site. Test this on a real phone.
4. Rebuild the Android app after changing the URL.

## 4. Rollback

Keep the Replit deployment running until everything below passes. To roll back,
point Median back to the Replit URL. Nothing on `main` changed.

## 5. Checks before switching over

- Sign up and sign in with Google and with email, on desktop and phone.
- Tracker: add, edit and delete entries; money health bar and motivation.
- Goals: savings goal, daily limit, streaks, month-end status.
- Analytics: charts load. Accounts: add, edit and delete a bank account.
- Median app: sign in and land inside the app.

## 6. Later cleanup (only after all checks pass)

Remove `.replit`, `.replitignore`, `replit.md`, `scripts/post-merge.sh`, the
three `.replit-artifact/` folders, the `@replit/*` packages, and
`artifacts/mockup-sandbox`. `artifacts/api-server` and its Clerk proxy can be
removed too if you never add a backend.
