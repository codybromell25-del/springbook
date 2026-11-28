/**
 * Spring Notes design tokens — "editorial letterpress".
 * Cream paper, deep ink, a classic serif for headings, small-caps labels,
 * hairline rules, one warm accent. Spring colours stay as the only other colour.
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
    accent: "#B4533A", // terracotta — primary action, links
    accentInk: "#F8F3EA", // text on accent
    brass: "#A67F3C", // secondary accent (numbers, ornaments)
    danger: "#9C2F2F",
  },
  dark: {
    paper: "#161411", // night ink
    paper2: "#201D18",
    paper3: "#2A261F",
    ink: "#F1EAD9",
    inkSoft: "#B8AF9E",
    inkMuted: "#7D7566",
    rule: "#35302A",
    accent: "#D9775C",
    accentInk: "#1A1512",
    brass: "#C9A35E",
    danger: "#E06B6B",
  },
} as const;

export type Palette = typeof palette.light;

export const fonts = {
  /** Headings, numbers, display — Instrument Serif (SIL OFL); Eighties Comeback is the paid upgrade path */
  display: "Instrument Serif",
  /** Body and UI — Instrument Sans */
  sans: "Instrument Sans",
} as const;

export const radii = { sm: 4, md: 8, lg: 12, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

/** Small-caps label style used for section headers and eyebrows */
export const eyebrow = { fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase" } as const;
