Extrackz Deployment Guide

Project overview

- Frontend: React + Vite + TypeScript
- Authentication: Clerk
- Package manager: pnpm
- Hosting: Vercel
- Android wrapper: Median.co

Local development

Requirements: Node.js and pnpm.

Install dependencies:

pnpm install

Start the frontend:

pnpm --filter @workspace/expense-tracker dev

Typecheck:

pnpm run typecheck

Production build:

pnpm run build

Environment variables

Configure the following variable in your local ".env.local" and Vercel project settings:

"VITE_CLERK_PUBLISHABLE_KEY"

Never commit actual credentials.

Clerk authentication

Use your own Clerk application and configure the required sign-in methods.

Verify sign-in, sign-out and authentication redirects after deployment. Existing accounts from another Clerk instance are not automatically transferred.

Vercel deployment

1. Import the Extracks GitHub repository into Vercel.
2. Configure the production branch as "main".
3. Configure the required environment variables.
4. Preserve the existing "vercel.json" configuration.
5. Deploy and test the preview before production.

Verify application functionality, authentication and data persistence.

Median Android application

1. Update the website URL in Median.
2. Verify authentication redirects.
3. Test Google sign-in on a physical Android device.
4. Rebuild the Android application after changing the website URL.

Final verification

Run:

pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build