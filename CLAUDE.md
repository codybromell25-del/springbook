# Spring Notes — instructions for Claude Code

Read `docs/HANDOVER.md` first: it is the full state of the project as of 9 Dec 2026 (what's built, what's live, what's next, every service and how to reach it). This file is the short operating manual.

## What this is
A class-planning + money app for freelance Pilates instructors. Brief in `docs/brief.md`, research in `docs/research.md`, V1 plan in `docs/plan.md`. Priority #1 is going live on the App Store and Google Play; the website (springbook.vercel.app) markets it and also serves the full app in the browser at `/app`.

## Layout (npm workspaces monorepo)
- `apps/mobile` — Expo SDK 58 / Expo Router / TypeScript / React Query / Supabase. The product. Also exported to web.
- `apps/web` — Next.js 16 / Tailwind v4. Marketing site, `/login`, `/account`, `/admin`, `/c/[token]` share cards, `/api/calendar/[token]` ICS feed, and `public/app/` = the committed Expo web export.
- `packages/shared` — design tokens, spring helpers, exercise seed. (The web app vendors `src/lib/springs.ts` locally because Vercel installs only `apps/web`; don't import `@springnotes/shared` from web code.)
- `supabase/` — migrations (all applied to the hosted project), edge functions (`redeem-code`, `delete-account`), `seed.sql` (126 starter exercises, already loaded), `config.toml`.

## Non-negotiables
- Keep this repo separate from Cody's other projects. Work only inside this folder.
- Never commit secrets. `.env`, `apps/mobile/.env`, `apps/web/.env.local`, `docs/*.local.md` are git-ignored on purpose. Ask the owner for keys; don't paste them into chat or docs.
- Supabase is in `eu-west-1` (GDPR). Every user-owned table has RLS; every app query must filter by the signed-in user (`owner_id = session.user.id`) — admins can read everything via RLS, so unscoped queries leak other users' data (this bug happened once; see HANDOVER).
- Store rules: Stripe is **web-only**. In-app subscriptions must go through Apple/Google billing (RevenueCat). Never link to web pricing from inside the app outside the US.
- Design: light-only paper/ink, black & white + spring-dot colours (yellow/blue/red/green). Display font DM Serif Display (app) / Bricolage Grotesque + DM Serif italic accents (web); Instrument Sans body. A colour pass (sage/butter/coral) is parked on branch `wip/calendar-demo-colour` — review before adopting.
- Starter exercise content: names/order/spring counts are facts; all prose is original. Never paste text from STOTT/BASI/Balanced Body manuals or Pilatesology PDFs. Spring settings are suggestions, never "correct".

## Commands
```bash
npm install                                   # root, installs all workspaces
npm run web                                   # Next.js dev on :3000
cd apps/mobile && CI=1 npx expo start --web --port 8081   # app in the browser (no simulator needed)
cd apps/mobile && npx expo start              # Expo Go / dev build on a phone
npm run export:web                            # re-export the app into apps/web/public/app — REQUIRED after any mobile change, then commit
npx supabase db push --linked                 # apply new migrations (needs SUPABASE_ACCESS_TOKEN in env)
npx supabase config push --yes                # push auth/config changes
npx supabase functions deploy <name> --no-verify-jwt
cd apps/mobile && npx tsc --noEmit && npx expo lint
npm run build -w web && npm run lint -w web
```
Every push to `main` auto-deploys the site on Vercel (project `springbook`, Root Directory `apps/web`). Vercel cannot run Expo, which is why the web bundle is committed.

## Verifying
There is no Xcode on the original dev Mac, so everything so far was verified via the Expo **web** build at phone width (375×812) and on the live site. Gestures (swipe, drag with hold), haptics, photo picking, PDF sharing, device-calendar import/write-back, and the lock-screen bits have NOT been verified on a real device — the first job for anyone with an Expo/EAS login and a phone.

## Test accounts
In the owner's git-ignored `docs/test-accounts.local.md` (ask Cody). Sign-in: email → "Use a password instead" → password. `tester@springnotes.test` is the instructor with demo data; `admin@springnotes.test` has the admin role. Email-code sign-in also works for any real inbox.

## Conventions
- Screens only talk to Supabase through hooks in `apps/mobile/src/lib/data.ts`, `data-extra.ts`, `schedule.ts` (optimistic updates with rollback are the norm).
- Undo toasts (`src/components/toast.tsx`) instead of confirm dialogs.
- Money is in cents; `formatMoney()` drops ".00" on whole euros.
- Sessions (`class_logs`) are the single source of money truth: planned / taught / cancelled (fee) / covered.
- Commit messages end with `Co-Authored-By: Claude <noreply@anthropic.com>` style lines as the previous history does; branch for anything not ready for `main`.
