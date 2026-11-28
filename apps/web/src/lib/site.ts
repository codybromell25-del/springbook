export const site = {
  name: "Spring Notes",
  title: "Spring Notes — Pilates class planner & earnings for instructors",
  description:
    "The one app a freelance Pilates instructor needs. Plan your classes, prep and review them, and keep track of what you're owed.",
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/$/, ""),
  publisher: "Spring Notes · Ireland",
  // Placeholder tokens — replace once the legal entity and contact address are final.
  legalName: "{{LEGAL_NAME}}",
  address: "{{ADDRESS}}",
  contactEmail: "{{CONTACT_EMAIL}}",
  lastUpdated: "28 November 2026",
  pricing: {
    monthly: "€9.99",
    yearly: "€79.99",
    trialDays: 14,
  },
} as const;

export const nav = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/support", label: "Support" },
] as const;

export const footerLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/support", label: "Support" },
  { href: "/delete-account", label: "Delete account" },
] as const;
