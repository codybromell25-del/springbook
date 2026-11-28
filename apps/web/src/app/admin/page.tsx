import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

// Placeholder. Auth (role = 'admin' via Supabase JWT claim) will be wired later.
export default function AdminPage() {
  return (
    <section className="mx-auto max-w-[1100px] px-5 py-24 sm:px-8">
      <p className="eyebrow eyebrow-brass">Admin</p>
      <h1 className="font-heading mt-4 text-3xl">Coming soon</h1>
      <p className="mt-3 text-ink-soft">This area is not yet available.</p>
    </section>
  );
}
