# Spring Notes — research findings (28 Nov 2026)

Four parallel research passes: stack, payments, store launch, competitors/UX. Condensed here; decisions are in [plan.md](plan.md).

---

## A. Stack

**Framework: Expo (React Native), SDK 58** — one TypeScript codebase for iOS + Android; same language as the Next.js website. New Architecture only. EAS Build/Submit handles cloud builds and store uploads (free: 15 iOS + 15 Android builds/month; Starter $19/mo). Expo Router for navigation. Flutter would mean a second language for the website; native doubles the work; Capacitor (webview) feels worse for drag-and-drop and offline.
- https://expo.dev/changelog/sdk-58 · https://docs.expo.dev/submit/introduction/ · https://expo.dev/pricing

**Website: separate Next.js site** in the same monorepo (`apps/web`), on Vercel. Better SEO/metadata than Expo web. Also hosts the admin dashboard (`/admin`) and the legal pages the stores require.

**Offline: Supabase Postgres + PowerSync (op-sqlite)** — Postgres↔SQLite sync, local writes queue and drain when online, last-write-wins is fine for a single-user-per-account app. Free tier: 2 GB synced/mo, 50 concurrent clients, pauses after 1 week idle → Pro $49/mo. Keep photos/videos out of sync (Supabase Storage + local cache; sync URLs only). Fallback if cost matters: Drizzle + expo-sqlite with a hand-rolled outbox.
- Rejected: WatermelonDB (New Arch untested, mid-rewrite), Legend-State v3 (still beta), Electric SQL (read-only sync), Firestore (no SQL/RLS).
- https://docs.powersync.com/client-sdk-references/react-native-and-expo · https://www.powersync.com/pricing

**Backend/auth: Supabase** (EU region). Free tier pauses after a week idle — go Pro ($25/mo) before the January test. Auth: Sign in with Apple + Google (native ID tokens → `signInWithIdToken`) + email magic link. Apple Guideline 4.8: if you offer Google login you must offer Sign in with Apple. Admin role via `user_roles` + Custom Access Token hook stamping `user_role` into the JWT + `authorize()` in RLS.
- https://supabase.com/docs/guides/database/postgres/custom-claims-and-role-based-access-control-rbac

**PDFs (class card, invoice): `expo-print` `printToFileAsync({html})`** + `expo-sharing`. HTML/CSS templates, renders on device, works offline.

**Drag reorder: `react-native-sortables`** (Reanimated 3/4, New Arch, haptics, auto-scroll). Persist a `position` column per class item.

**Subscriptions SDK: RevenueCat `react-native-purchases`** (needs a dev build, not Expo Go).

**Timeline: ~10–14 weeks** to both stores for one dev with AI tooling; store review cycles and media handling are the schedule risks, not code.

---

## B. Payments — the critical finding

**Stripe cannot be the in-app payment method.** Apple 3.1.1 and Google Play Billing policy still require native In-App Purchase / Play Billing for digital subscriptions bought inside the app. Regional exceptions exist (US link-out at 0% pending a SCOTUS decision; EU DMA link-out at 10% SBP with entitlements, disclosure sheets, monthly reporting and a 12-month lock-in; Google billing choice at 10% in EEA/UK) but for an indie the net saving is ~5 points and the admin cost is not worth it at launch.
- https://developer.apple.com/app-store/review/guidelines/ · https://www.apple.com/newsroom/2026/08/apple-announces-changes-for-apps-in-the-european-union/ · https://support.google.com/googleplay/android-developer/answer/17161464

**Commissions:** Apple Small Business Program 15% (enrol in App Store Connect); Google subscriptions 15%; Stripe IE ≈ 1.5% + €0.25 (+0.7% Billing, +0.5% Tax) ≈ 2.7% all-in.

**The compliant shape ("Multiplatform Services", Apple 3.1.3(b)):** sell on the **website via Stripe** at 0% store cut; the app reads the entitlement on login **and also offers IAP/Play Billing**. Never mention the web price inside the app (outside the US). Market the web price by email/website — explicitly allowed.

**RevenueCat = single entitlement system** across iOS, Android and Stripe web. Free to $2,500 monthly tracked revenue, then 1%. Supports Stripe Billing as a purchase source via webhooks (flat-rate recurring prices, trials, coupons). Alternatives: Adapty (free to $5k MTR), Superwall, Qonversion.
- https://www.revenuecat.com/docs/web/integrations/stripe · https://www.revenuecat.com/pricing/

**Trials and codes:**
- Native introductory free trial on both stores (7-day minimum on Apple). Apple **offer codes** (custom codes like `STUDIOXYZ`, up to 25k redemptions, ≤6 months) and Google **promo codes** (subscriptions only, 3–90 day trial, 10k/quarter) for public marketing.
- For beta testers / partner studios: **own redeem-code system** — codes table in Supabase (code → entitlement, duration, max redemptions, partner tag); app posts code → Edge Function validates → calls RevenueCat **grant promotional entitlement** (`expires_at` or `lifetime`). One code works on every platform, no store limits, no cost. Compliant because codes are *free grants, not sold*, and IAP remains available.
- https://www.revenuecat.com/docs/api-v1/entitlements · https://developer.apple.com/help/app-store-connect/manage-subscriptions/set-up-offer-codes

**Revolut:** Revolut Merchant is cheaper (1% + €0.20) but has no subscription/entitlement ecosystem and would mean two processors. **Stripe already offers Revolut Pay as a payment method** in IE/EU/UK with recurring support — one toggle in the Stripe dashboard. Payouts from Stripe can go to a Revolut Business IBAN.
- https://docs.stripe.com/payments/revolut-pay

**Tax:** stores are merchant of record (they handle VAT). For web sales you are the seller: Irish VAT until cross-border B2C exceeds €10k/yr, then Union OSS; Stripe Tax (0.5%) computes rates and produces OSS reports. Confirm Irish VAT registration status with an accountant.

---

## C. Store launch

**Accounts**
- Apple Developer: $99/yr. Individual = 1–3 days, your personal name shown as seller. Organisation = needs legal entity + D-U-N-S (free, ~1–2 weeks) + domain email/website. Apps can be transferred individual → org later, with friction.
- Google Play Console: $25 one-off + ID verification. **Personal accounts must run a closed test with ≥12 testers for 14 continuous days before production access** (then ~7-day review). Organisation accounts are exempt. The January 10–20 instructor test covers this *if* they're on the **closed** track (internal doesn't count) and the account is opened early enough — ~4 weeks minimum before production.
- **EU DSA trader status (both stores):** a subscription app = trader. Apple shows address/phone/email on EU product pages; Google will show it worldwide from 1 Mar 2027. If you don't want a home address public, use a company with a registered-office/virtual-office address.
- https://support.google.com/googleplay/android-developer/answer/14151465 · https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/

**Review requirements that trip up new apps**
- Privacy policy URL in metadata *and* in-app; App Privacy labels (cover every SDK); Google Data Safety form.
- **In-app account deletion** (Apple 5.1.1(v)); Google also needs a public web URL to request deletion. Revoke Sign in with Apple tokens on deletion.
- Sign in with Apple required if Google login offered (4.8).
- **Paywall (Apple 3.1.2):** title, length, price, what's included, working Privacy + Terms links, auto-renew statement; Terms of Use link also in the App Store description/EULA field — most common rejection. Google: cost, frequency, auto-renew, trial terms, how to cancel.
- **Restore purchases** button on the paywall (both).
- Screenshots: iPhone 6.9" set (1320×2868) covers all iPhones; iPad only if enabled — ship iPhone-only at launch. Play: 2–8 phone shots, 512×512 icon, 1024×500 feature graphic.
- Demo account with seeded data for reviewers. `ios.config.usesNonExemptEncryption: false` in app.json.

**January test:** TestFlight *external* group (public link, Beta App Review <24h, 90-day builds) + Play **closed** track. EAS Update channels `preview` / `production` for OTA JS fixes (allowed by both stores for bug fixes/UI, not new features).

**Admin:** Supabase Studio is enough for January (invite, ban). Then a small `/admin` route in the Next.js app (server actions with service key, guarded by `role='admin'`): grant free access, suspend, view usage, manage codes. `auth.admin.inviteUserByEmail`, `updateUserById({ban_duration})`, `deleteUser`.

**Landing page:** hero (outcome headline, one real screen, one CTA) → store badges or waitlist → 3 benefit blocks → instructor quotes → pricing → FAQ (cancellation, privacy) → footer with Privacy, Terms, Support, account-deletion page, publisher identity. Smart App Banner meta tag; `/.well-known/apple-app-site-association` + `assetlinks.json`. Waitlist = Supabase table + Resend confirmation.

**ASO:** iOS 30-char title + 30-char subtitle + 100-char keyword field; Play 30-char title + 80-char short description. Keywords: pilates, instructor, teacher, reformer, class, planner, studio, notes, cues, springs, invoice.

**GDPR:** after-class notes about clients may be health data (Art. 9). App is *processor*, instructor is *controller*. Supabase project in EU region; Supabase DPA auto-incorporated; one privacy policy URL for stores/app/web (iubenda or Termly); export + delete per client; warn users not to store more than needed. Disclose Apple/Google/Supabase/RevenueCat/Stripe/Resend as third parties.

---

## D. Competitors and UX

**The niche went from ~0 to ~10 apps in 18 months.** All stop at "plan + teach"; **none does the money side for a multi-studio freelancer.**

| App | Price | Platform | Gap vs Spring Notes |
|---|---|---|---|
| ReformerFlow | $14.99/mo, $89.99/yr | iOS+Android | reformer-only, video-heavy, no money |
| Planoura | $19.99/mo | iOS/Android | expensive, no spring counter, no money |
| Rō Instruct | £14.99/mo | iOS | reformer-only, no money |
| **Forme** | Free (2 classes) / $99.99/yr | Web+iPhone | **closest** — has spring-change minimising, brand colours, AI, PDF; no money, no notes |
| Hone | $14/mo instructor | iOS/Android/web | studio-ops product |
| The Class Plan | $22.99–29.99/mo | iOS | very expensive |
| **Plush Pilates** | $9.99/mo, $99.99/yr | iOS (Mar 2026) | has generic client invoicing, not studio pay rates |
| Momence/Mindbody | $60–199/mo per studio | — | one studio's view only, if the studio configures it |
| Notion/Etsy templates | $1–18 | — | **the real incumbent**: planner + income tracker demand proven |

**Spring colours differ by brand** — Balanced Body blue = light, Merrithew blue = medium; BB red = medium, Merrithew red = heavy. Store springs as abstract **light/medium/heavy + count**; render brand colours **per studio** (freelancers face different beds at each studio). Nobody does per-studio.

**Content is safe to seed:** exercise names, order and spring counts are facts/ideas, not copyrightable (Bikram v. Evolation, 9th Cir. 2015; "Pilates" generic since 2000). The classical 34 mat order and classical reformer order with spring counts are universally published. Write **original** one-line descriptions and cues; never copy STOTT/BASI/Balanced Body manuals, Pilatesology PDF text, or trademarks (Megaformer, Lagree). Ship ~34 mat + ~60–80 reformer exercises, editable, suggestions not "correct".

**Invoice legal minimum (IE/UK non-VAT-registered sole trader):** your name/address, studio name/address, unique sequential number, invoice date, supply period, line items (e.g. "Reformer 55 min, Tue 4 Nov 18:00"), qty, rate, total, due date, IBAN/BIC. **Never show a VAT line or VAT number unless VAT-registered** (in IE a non-registered trader showing VAT becomes liable for it). Default "no VAT" with optional VAT toggle later. Keep records 6 years.

**UX patterns to copy:** Things 3 drag (visible handles, haptic grab, drag blocks as a unit); Strong (minimal chrome, one tap target in-session); Seconds Interval Timer (now + next readable across a room, landscape); Linear/Bear monochrome (greys + one accent; spring colours the only other colour). Subscription: free to build, **paywall at the moment of value** (first run-through or first invoice); hard paywall converts 10.7% vs freemium 2.1%; 14-day trial beats 3-day; monthly default, annual as the offer; don't lead with annual (72% year-1 churn).

**Market:** UK ~2,000 studios, ~20k Pilates/yoga studio employees, instructors paid £25–60/class, 64% say training didn't prepare them for the business side. Ireland: thin data, likely low thousands. US ~100k. ClassPass reformer bookings +71% YoY. €8–12/mo is a third to half of one class fee; competitors charge $14–30 for planning alone. Serviceable UK+IE market plausibly 15–30k; 2% at €10 ≈ €36–72k ARR — solid indie business.

**Red flags:** crowded category (differentiate on money + simplicity, not library size); spring settings are opinionated (editable, never "correct"); VAT on invoices; don't import proprietary content; validate Dublin payment habits (Revolut-to-Revolut common → "mark as paid" matters more than payment links).
