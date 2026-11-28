import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

// Placeholder. Auth (role = 'admin' via Supabase JWT claim) will be wired later.
export default function AdminPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-24 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Admin — coming soon</h1>
      <p className="mt-3 text-muted">This area is not yet available.</p>
    </section>
  );
}
