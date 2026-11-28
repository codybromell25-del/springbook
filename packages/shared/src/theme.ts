/**
 * Spring Notes design tokens — "editorial letterpress".
 * Cream paper, deep ink, a classic serif for headings, small-caps labels,
 * hairline rules. Black and white only (light mode only); spring colours are the only other colour.
 * Used by both the Expo app and the Next.js site so they read as one product.
 */
export const palette = {
  light: {
    paper: "#F4EFE6", // page background (warm cream)
    paper2: "#ECE5D6", // cards / inset surfaces
    paper3: "#E2D9C6", // pressed / selected
    ink: "#1C1A17", // primary text
    inkSoft: "#5B564D", // secondary text
    inkMuted: "#948C7E", // hints, captions
    rule: "#D6CCB9", // hairlines
    accent: "#1C1A17", // black & white only — the accent is ink
    accentInk: "#F4EFE6", // text on accent
    brass: "#8A847A", // ornaments — muted grey, no gold
    danger: "#9C2F2F",
  },
} as const;

export type Palette = typeof palette.light;

export const fonts = {
  /** Headings, numbers, display — DM Serif Display (SIL OFL); Eighties Comeback is the paid upgrade path */
  display: "DM Serif Display",
  /** Body and UI — Instrument Sans */
  sans: "Instrument Sans",
} as const;

export const radii = { sm: 4, md: 8, lg: 12, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

/** Small-caps label style used for section headers and eyebrows */
export const eyebrow = { fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase" } as const;
