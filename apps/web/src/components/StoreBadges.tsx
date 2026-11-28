/**
 * STORE BADGES — PLACEHOLDER.
 *
 * Renders nothing until NEXT_PUBLIC_APP_STORE_URL and/or NEXT_PUBLIC_PLAY_STORE_URL
 * are set (Vercel env vars). When the apps are live:
 *   1. Set the env vars to the public store listing URLs.
 *   2. Drop the official badge artwork into /public/badges/ (Apple and Google
 *      both require their own artwork, unmodified) and swap the text links
 *      below for <Image> tags.
 *   3. Optionally replace the waitlist form on the landing page with this.
 */
const appStoreUrl = process.env.NEXT_PUBLIC_APP_STORE_URL;
const playStoreUrl = process.env.NEXT_PUBLIC_PLAY_STORE_URL;

export function StoreBadges({ className = "" }: { className?: string }) {
  if (!appStoreUrl && !playStoreUrl) return null;

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {appStoreUrl && (
        <a
          href={appStoreUrl}
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center rounded-lg border border-foreground px-5 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
        >
          Download on the App Store
        </a>
      )}
      {playStoreUrl && (
        <a
          href={playStoreUrl}
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center rounded-lg border border-foreground px-5 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
        >
          Get it on Google Play
        </a>
      )}
    </div>
  );
}
