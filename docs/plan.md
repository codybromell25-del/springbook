# Spring Notes — V1 plan and decisions (28 Nov 2026)

Based on [brief.md](brief.md) and [research.md](research.md).

## Decisions

| Area | Decision | Why |
|---|---|---|
| App | **Expo SDK 58 (React Native) + TypeScript + Expo Router** | One codebase for iOS + Android, same language as the site, best EAS store tooling |
| Website + admin | **Next.js on Vercel**, same monorepo | SEO landing page, legal pages the stores require, `/admin` dashboard |
| Backend | **Supabase (EU region)** — Postgres, Auth, Storage, RLS, Edge Functions | Simplest safe setup; roles via JWT claims |
| Offline | **PowerSync + op-sqlite** (fallback: expo-sqlite + outbox) | Class plans open instantly with no wifi; writes sync later |
| In-app payments | **Native IAP / Play Billing via RevenueCat** — not Stripe | Store rules require it; Stripe in-app would be rejected |
| Web payments | **Stripe Checkout + Billing + Tax**, with **Revolut Pay enabled inside Stripe** | 0% store cut on web sales; Revolut covered without a second processor |
| Entitlements | **RevenueCat** unifies iOS + Android + Stripe | One `app_user_id` → one entitlement everywhere |
| Trial | Native 14-day free trial on both stores; **own redeem-code system** grants RevenueCat promotional entitlements | Codes work cross-platform, unlimited, free; used for beta testers and partner studios |
| Roles | `admin` / `instructor` in `user_roles`, stamped into JWT by an auth hook | Admin grants access, suspends, manages codes |
| Pricing | €9.99/mo, €79.99/yr (≈2 months free); test with first users | Brief's €8–12 range; undercuts every planner except Forme/Plush |
| PDFs | `expo-print` HTML templates | Class card + invoice, on device, offline |
| Design | Black/white/greys + one accent; spring colours are the only other colour, **rendered per studio's reformer brand** | Calm, and solves the Balanced Body vs Merrithew colour trap |
| Content | Seed ~34 mat + ~70 reformer exercises by name/level/spring count with **original** cues; all editable | Facts aren't copyrightable; prose and photos are |

## Answers to Catherine's six questions
1. **Web or phone first?** Phone app (both stores) is the product; a Next.js landing site ships alongside it. Expo gives both platforms from one codebase.
2. **Time and cost for V1?** ~10–14 weeks of build. Running costs at launch ≈ €100/mo: Apple $99/yr, Google $25 once, Supabase Pro $25, PowerSync free→$49, EAS free→$19, Vercel free, RevenueCat free to $2.5k MTR, Stripe per-transaction.
3. **AI class builder?** Realistic for "later": the structured library (exercise, level, springs, time) makes it a constrained generation problem. Cost ≈ fractions of a cent per plan with Haiku 4.5; a €0.10–0.30/user/month ceiling at normal use. Not in V1.
4. **Logins, payments, data safety?** Supabase Auth (Apple + Google + email) in EU region, RLS on every table, stores as merchant of record for in-app, Stripe for web, RevenueCat for entitlements, one privacy policy, in-app account deletion.
5. **Offline?** Solved by design with PowerSync — local SQLite is the source of truth on device; sync is background.
6. **Involvement** — for Cody and Catherine to discuss.

## Must-do before January (admin, not code)
1. Decide **Individual vs Irish Ltd** for the developer accounts — affects the public DSA trader address and whether Google's 12-tester/14-day rule applies. Recommendation: Ltd if one exists or is planned; otherwise Individual now and transfer later.
2. Enrol **Apple Developer** ($99) and **Google Play Console** ($25); ID verification; declare trader status.
3. Create **Supabase** project (EU), **RevenueCat** project, **Stripe** account (enable Revolut Pay, Apple Pay, Google Pay, SEPA), **Expo/EAS** account, **Vercel** project, **Resend** account.
4. Buy the domain; publish Privacy, Terms, Support, Account-deletion pages early (needed for store listings).
5. Start the Google **closed** test with ≥12 instructors as soon as a build exists — the 14-day clock.
6. Check **"Spring Notes"** name availability on both stores and as a domain/trademark.

## Build order (10–14 weeks)
| Wk | Deliverable |
|---|---|
| 1 | Monorepo: `apps/mobile` (Expo), `apps/web` (Next.js), `packages/shared` (types, pricing, exercise seed). Supabase schema + RLS + roles hook. PowerSync sync rules. EAS dev builds on real devices. Landing page skeleton live with legal pages + waitlist. |
| 2–4 | Library (seeded, editable, photo/video, local cache). Class builder: pick type/length/level, drag exercises, blocks, live time + spring-change counter, duplicate, 6-week block. Offline verified in airplane mode. |
| 5–6 | Run-through mode (now/next/springs, giant Next, landscape). One-page class card PDF + share/print. After-class notes → logs class against studio. Studios + pay rates + per-studio spring brand. Monthly "who owes me". Invoice PDF (no-VAT default). Yearly total. |
| 7–8 | Auth (Apple/Google/email), account deletion, RevenueCat paywall (compliant text, restore purchases), redeem-code flow + Edge Function, Stripe web checkout + webhook → RevenueCat, admin `/admin` (users, grant/suspend, codes). |
| 9–10 | Polish, empty states, haptics, onboarding, analytics + crash reporting (Sentry), store assets/screenshots, privacy labels, Data Safety form, demo account. TestFlight external + Play closed track. |
| 11–12 | Instructor test feedback loop via EAS Update `preview`. Store submission (expect one Apple rejection round). Landing page swaps waitlist for store badges. |

## Repo layout (target)
```
springbook/
  apps/
    mobile/        Expo app (iOS + Android)
    web/           Next.js: landing, legal, /admin, Stripe webhook
  packages/
    shared/        types, zod schemas, pricing constants, exercise seed data
  supabase/        migrations, RLS policies, auth hook, edge functions (redeem-code, revenuecat-webhook, stripe-webhook)
  docs/            brief, research, plan, store checklist
```
