# Spring Notes — handover (9 December 2026)

Written for the next engineer (and their Claude) taking this over from Cody Bromell. Everything below is the actual state of the repo, the hosted services and the open decisions. Read `CLAUDE.md` for the day-to-day operating rules.

---

## 1. The product in one paragraph

Spring Notes is the one app a freelance Pilates instructor needs: plan classes (mat and reformer, with spring settings per exercise and a live spring-change counter), teach from a run-through screen, keep an exercise library, and know what every studio owes you — driven by a weekly timetable, with one-tap invoices. Product owner: **Catherine Keon** (Pilates instructor, Dublin); brief in `docs/brief.md`. Market research and competitive analysis: `docs/research.md`. Original V1 plan and stack decisions: `docs/plan.md`.

Target: test with 10–20 instructors in **January 2027**, then launch on the **App Store and Google Play** (priority #1). Pricing: €9.99/month or €79.99/year, 14-day free trial.

---

## 2. Where everything lives

| Thing | Where | Notes |
|---|---|---|
| Code | `github.com/codybromell25-del/springbook` (branch `main`) | **Public repo** — recommended to make private (commercial code). Cody's personal GitHub account. |
| Website + web app | https://springbook.vercel.app | Vercel project `springbook`, Root Directory `apps/web`, auto-deploys from `main`. Env vars already set (see §6). |
| In-browser app | https://springbook.vercel.app/app | The Expo app exported to web and committed at `apps/web/public/app/`. |
| Database / auth / storage / functions | Supabase project **spring-notes**, ref `vefsqeqpicbxmrzhzbfl`, region `eu-west-1` (Ireland), org `springbook` | Free plan — **pauses after 1 week idle**; move to Pro ($25/mo) before the January test. |
| Local checkout | `~/Documents/springbook` on Cody's Mac | npm workspaces monorepo. No Xcode on that Mac. |
| Design tokens | `packages/shared/src/theme.ts`, `apps/mobile/src/constants/theme.ts`, `apps/web/src/app/globals.css` | Keep in step by hand. |
| Licences | `docs/licences/` | Fonts in use are all SIL OFL via Google Fonts (DM Serif Display, Instrument Sans, Bricolage Grotesque). Panchang (ITF FFL) and Zaslia were tried and dropped. |

Accounts that do **not** exist yet (needed before launch): Apple Developer, Google Play Console, Expo/EAS, RevenueCat, Stripe, Resend. See §9.

---

## 3. Architecture

```
springbook/
  apps/mobile/        Expo SDK 58, Expo Router, TS, React Query (persisted → offline reads), Supabase JS
    src/app/(auth)/sign-in.tsx            email code, password, Sign in with Apple (iOS)
    src/app/onboarding/                   name → studios → timetable → starter class
    src/app/(tabs)/home|schedule|plan|library|money|settings
    src/lib/data.ts, data-extra.ts, schedule.ts, builder.ts, device-calendar.ts, invoice-html.ts
    src/components/ui.tsx, toast.tsx, banner.tsx, spring-dots.tsx, class-item-row.tsx, schedule-bits.tsx
  apps/web/           Next.js 16 (App Router, React 19, Tailwind v4)
    src/app/page.tsx                      marketing page (hero stage, feature cards, in-phone demo, pricing, FAQ)
    src/app/login, account, admin         auth + admin dashboard (@supabase/ssr, proxy.ts refreshes cookies)
    src/app/c/[token]                     public read-only class card
    src/app/api/share, api/calendar/[token]   share links; ICS feed
    src/components/PhoneDemo.tsx          the interactive builder-in-an-iPhone demo
    public/app/                           committed Expo web export (regenerate with `npm run export:web`)
  packages/shared/    tokens, spring helpers (countSpringChanges, tidy), exercise seed (126 rows)
  supabase/           migrations, functions/redeem-code, functions/delete-account, seed.sql, config.toml
  docs/               brief, research, plan, this file, licences
```

**Auth & roles.** Supabase Auth (email OTP, password, Apple). `public.user_roles` + a *custom access token hook* stamps `user_role` (`admin` | `instructor`) into every JWT; `public.is_admin()` is used in RLS. Migration `20261128120000_auth_hook_read_roles.sql` is essential — without it the hook can't read roles under RLS and everyone is "instructor".

**Data model** (`supabase/migrations/20261128000000_init.sql` + `20261129100000_schedule.sql`):
- `profiles` (name, invoice details, VAT flag, entitlement mirror), `user_roles`
- `studios` (pay rate, currency, **reformer brand** — spring colours differ per brand: Balanced Body blue = light, Merrithew blue = medium, so springs are stored as abstract weights and rendered per studio)
- `exercises` (starter rows have `owner_id null`; users copy/edit; `media_paths` in Storage bucket `media`)
- `classes`, `class_items` (ordered, snapshot of name/springs/cues)
- `schedule_slots` (weekly recurring per studio) → `class_logs` = **sessions** with `status` planned/taught/cancelled/covered, `scheduled_at`, fees. RPC `generate_sessions(owner, from, to)` is idempotent; ending a slot trims future planned sessions. Money: expected = planned+taught; confirmed = taught (+ cancellation fees); invoices only include billable sessions.
- `invoices`, `access_codes`/`code_redemptions` (free-access codes), `class_shares` (public card links), `calendar_feeds` (ICS tokens), `waitlist`.

**Offline.** React Query with an AsyncStorage persister (reads work offline; mutations queue). PowerSync was researched and deferred (`docs/research.md` §A) — the data layer is isolated in `src/lib/*.ts` so it can be swapped.

**Payments (designed, not built).** Store rules forbid Stripe inside the app. Plan: RevenueCat for App Store + Play subscriptions (14-day intro trial), Stripe Checkout on the website at 0% store cut (same account, "Multiplatform Services" rule), RevenueCat as the single entitlement system, and our own codes → RevenueCat promotional entitlements (`supabase/functions/redeem-code` already does the DB side and calls RevenueCat if `REVENUECAT_SECRET_KEY` is set). Revolut Pay is a toggle inside Stripe. Full detail: `docs/research.md` §B.

---

## 4. What is built and verified (as of 9 Dec 2026)

Verified = exercised in the Expo **web** build at 375×812 and/or on the live site. Nothing has been run on a physical phone yet (no Expo login on the original Mac) — see §8.

**App**
- Sign-in (email code / password / Apple), account deletion (edge function), first-run onboarding that ends with a real starter class.
- Home: schedule-driven "Up next" (one tap → run-through → pre-filled log), nudges for past sessions ("Did Tuesday 6pm happen?" Yes / Cancelled / Covered), expected vs taught this month, per-studio owed rows, offline badge.
- Week (schedule): weekly classes per studio, sessions with status, one-off/cover sessions, end a class (Undo), import-from-calendar screen (device only), subscribe link.
- Plan: builder with live minutes / spring changes / exercises, drag-reorder (handle), auto block labels, "same springs" suggestions, **Tidy springs**, long-press peek, swipe/“…” duplicate & delete with Undo, per-item editor (springs steppers, bar/headrest/straps, cues, note), run-through (tap zones, landscape, optional timer), printable class card PDF (expo-print).
- Library: 126 starter exercises (44 mat / 82 reformer), detail, edit own, "make my own copy", photos (expo-image-picker → Storage), "add to a class".
- Money: who owes you, expected vs taught, one-tap invoice PDF (IE/UK sole-trader fields; VAT line only if registered), mark paid; studios with pay rates and reformer brand.
- Settings: redeem code, invoice details, calendar write-back toggle (device only), ICS subscribe link, sign out, delete account.
- Light-only paper/ink design; undo toasts; optimistic updates everywhere.

**Website**
- Product landing page (redesigned 29 Nov): hero, three-phone stage, proof row, feature cards, the **real builder running inside an iPhone** (`PhoneDemo.tsx`), money story, pricing, FAQ, ink CTA, legal pages (privacy/terms/support/delete-account with `{{LEGAL_NAME}}`-style tokens still to fill), waitlist (writes to `waitlist`).
- `/login`, `/account` ("Open the app" hands the session to `/app` via URL hash), `/admin` (waitlist, users: grant access / suspend / make admin; access codes), `/c/[token]` share cards, `/api/share`, `/api/calendar/[token]` ICS feed.

**Backend**
- All four migrations applied to the hosted DB; seed loaded; edge functions `redeem-code` and `delete-account` deployed; auth config pushed (site URL + redirect allow-list incl. `springbook.vercel.app`, localhost, `springnotes://`).

---

## 5. Branches and unfinished work

- `main` — everything above, deployed.
- `wip/calendar-demo-colour` — a second in-phone demo ("Connect your calendar": Google/Apple → tick your classes → Week fills in) plus a restrained retro colour pass (sage `#2F6B4F` accent, butter `#F3D36B`, coral `#E07A5F`). Builds and lints clean but **was not reviewed or screenshot-checked** (the session hit a usage limit mid-review). Review it, then merge or discard. Cody asked for both features.

Small known nits: the "SPRING CHANGES" eyebrow wraps inside the tiny static phone mocks on the site; `HeroCarousel.tsx` is unused but kept.

---

## 6. Environment variables and secrets

Secrets are **not** in the repo and must come from Cody (password manager / secure channel). Names:

Root `.env` (CLI): `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_ACCESS_TOKEN` (personal access token for `supabase` CLI; generate your own at supabase.com/dashboard/account/tokens — scope it to the `springbook` org).
`apps/mobile/.env`: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (later: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `…_ANDROID_KEY`).
`apps/web/.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL` (later: Stripe keys, `RESEND_API_KEY`, `REVENUECAT_SECRET_KEY`).
Vercel already has the four `NEXT_PUBLIC_*`/`SUPABASE_SECRET_KEY` vars for all environments.
Edge functions need `REVENUECAT_SECRET_KEY` set as a Supabase secret when RevenueCat exists.

**Rotate the Supabase keys before launch** — they were pasted into a chat during setup. Test-account passwords live in Cody's git-ignored `docs/test-accounts.local.md`.

---

## 7. Daily workflow

1. `npm install` at the root.
2. Mobile in the browser: `cd apps/mobile && CI=1 npx expo start --web --port 8081` (CI mode = no file watching; restart after adding routes). Typed routes regenerate on start.
3. Website: `npm run web` (port 3000) or `npm run dev -w web -- --port 3077`.
4. DB change → new file in `supabase/migrations/` → `npx supabase db push --linked`. Use `extensions.gen_random_bytes` (pgcrypto lives in `extensions`); index expressions must be immutable (use stored generated columns for dates).
5. After **any** mobile change that should reach `/app`: `npm run export:web` from the root, commit `apps/web/public/app/`, push. Vercel builds only `apps/web`.
6. Typecheck + lint both apps before committing (`CLAUDE.md` has the commands). Web lint ignores `public/app/**`.
7. Ad-hoc SQL without psql: `POST https://api.supabase.com/v1/projects/vefsqeqpicbxmrzhzbfl/database/query` with the access token.

---

## 8. Not yet verified on a device (first job)

Needs an Expo/EAS account + a dev build (`eas build --profile development`; many modules aren't in Expo Go): drag-reorder hold gesture, swipe rows, haptics, long-press peek, reanimated pulses, photo picker + Storage upload, `expo-print` share/print sheets, `expo-calendar` import and write-back (plugin + permission string are in `app.json`), keep-awake, Sign in with Apple (needs the Apple key + Supabase Apple provider config), landscape run-through.

---

## 9. Launch checklist (from `docs/research.md` §C — the store rules)

1. **Accounts (Individual, Ireland):** Google Play Console ($25; new personal accounts must run a **closed test with ≥12 testers for 14 days** before production access — start early; put January testers on the *closed* track), Apple Developer ($99), Expo/EAS, RevenueCat, Stripe (enable Revolut Pay, Apple/Google Pay, SEPA), Resend. EU DSA trader status must be declared on both stores (a subscription app = trader; a home address becomes public unless a company/virtual office is used).
2. **Payments:** RevenueCat products `springnotes_monthly` / `springnotes_yearly` (ids in `packages/shared/src/pricing.ts`), paywall with Apple 3.1.2 wording + restore purchases, Stripe Checkout on `/account`, webhooks → RevenueCat → `profiles.entitlement_*`.
3. **Store review musts:** privacy policy URL (fill the `{{ }}` tokens in `apps/web/src/lib/site.ts`), App Privacy labels + Data Safety form, in-app account deletion (done) + web deletion page (done), Sign in with Apple (done, needs config), demo account for reviewers (use the instructor test account), `usesNonExemptEncryption: false` (done), screenshots (6.9" iPhone set; iPhone-only at launch), store title suggestion "Spring Notes: Pilates Planner" (plain "SpringNotes" already exists on the App Store; `springnotes.app/.com` taken, `.ie/.io/.co` free — **name not yet decided with Catherine**).
4. **Content:** Catherine should review the starter library and spring suggestions before testers see it (`packages/shared/src/exercise-seed.ts`; regenerate `supabase/seed.sql` from it).
5. **Ops:** Supabase Pro, rotate keys, make repo private, Sentry or EAS Observe, EAS Update channels `preview`/`production`.

---

## 10. Roadmap after V1 (owner's wishes, in order)

- Two-way Google Calendar sync via Google's API (needs OAuth app review; current import reads the phone's calendars and the ICS feed covers the other direction).
- Desktop two-pane layout and keyboard shortcuts for `/app` (`/` search, arrows + Enter to add, ⌘Z undo, `N` new class).
- Lock-screen/home widget: "Up next" with springs.
- Duplicate last week / 6-week progressive block; share link button inside the app (API exists at `/api/share`).
- AI "type a class, get a plan" (library is structured for it), voice capture, studio shared library, teacher-training mode (all in the brief as "later").

---

## 11. Decisions log (so nobody re-litigates them)

- Expo over Flutter/native; Next.js for the site; Supabase (EU) over Firebase/Convex; RevenueCat for entitlements; PowerSync deferred.
- Stripe web-only; Revolut via Stripe; own code system for free access.
- Design went: black/white → "editorial letterpress" (paper/ink, serif) → black & white only, light only → product-page redesign with Bricolage headlines. Cody rejected: dark mode, gold/terracotta accents, a document-like sparse page, phones tilted off-centre in cards, a web-widget demo (must look like the app on an iPhone).
- Starter exercise library is a placeholder Cody agreed to keep for building; prose is original, names/counts are public facts.
- Developer accounts will be Individual, not a company.
- Admin role is granted from `/admin` ("Make admin"); Cody's own email has an auth account that is still an instructor.
