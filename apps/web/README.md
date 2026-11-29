# Spring Notes — web

Marketing site, legal pages (`/privacy`, `/terms`, `/support`, `/delete-account`), email waitlist and the future `/admin` dashboard for Spring Notes. Next.js 16 (App Router, Tailwind v4, TypeScript), deployed on Vercel.

Env vars (see `.env.example`): `NEXT_PUBLIC_SITE_URL` (canonical URL for metadata/sitemap), `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (waitlist insert via RLS — the site builds and renders without them; only the form submit fails gracefully), `SUPABASE_SECRET_KEY` (server-only, for `/admin` later), `NEXT_PUBLIC_APP_STORE_URL` / `NEXT_PUBLIC_PLAY_STORE_URL` (store badges appear once set).

Run `npm run dev -w web` from the repo root; `npm run build -w web` and `npm run lint -w web` must pass before pushing. Legal copy contains `{{LEGAL_NAME}}`, `{{ADDRESS}}`, `{{CONTACT_EMAIL}}` tokens in `src/lib/site.ts` to replace before launch.

## In-browser app (`/app`)

`public/app/` is the Expo web build of `apps/mobile`, committed so Vercel can serve it without Expo tooling.
After changing the mobile app, regenerate it from the repo root and commit the result:

```bash
npm run export:web
```
