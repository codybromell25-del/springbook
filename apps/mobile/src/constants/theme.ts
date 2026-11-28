/**
 * Spring Notes design tokens — editorial letterpress.
 * Mirrors packages/shared/src/theme.ts. Cream paper, deep ink, DM Serif Display for
 * for headings and numbers, Instrument Sans for UI, small-caps eyebrows, hairline
 * rules, one terracotta accent. Spring colours are the only other colour.
 */
const paper = {
  text: "#1C1A17",
  textSecondary: "#4F4B44",
  textMuted: "#8A847A",
  background: "#F4EFE6",
  surface: "#ECE5D6",
  surfaceSelected: "#E2D9C6",
  border: "#D6CCB9",
  accent: "#1C1A17", // black & white only: the accent IS ink
  accentText: "#F4EFE6",
  ink: "#1C1A17",
  inkText: "#F4EFE6",
  brass: "#8A847A", // no gold — ornaments are muted grey
  danger: "#9C2F2F",
} as const;

/** Light only — the product is paper and ink regardless of system setting. */
export const Colors = { light: paper, dark: paper } as const;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = {
  /** Display face — DM Serif Display (SIL OFL): heavy, high-contrast, true italic. */
  serif: "DMSerifDisplay_400Regular",
  serifRegular: "DMSerifDisplay_400Regular",
  serifStrong: "DMSerifDisplay_400Regular",
  serifItalic: "DMSerifDisplay_400Regular_Italic",
  sans: "InstrumentSans_400Regular",
  sansMedium: "InstrumentSans_500Medium",
  sansSemiBold: "InstrumentSans_600SemiBold",
} as const;

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const Radius = { sm: 4, md: 8, lg: 12, pill: 999 } as const;

export const Type = {
  title: { fontFamily: Fonts.serif, fontSize: 34, lineHeight: 38, letterSpacing: -0.6 },
  heading: { fontFamily: Fonts.serif, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  /** Big numbers (money, counters) */
  numeral: { fontFamily: Fonts.serif, fontSize: 30, lineHeight: 34, letterSpacing: -0.6 },
  body: { fontFamily: Fonts.sansMedium, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: Fonts.sansSemiBold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 18 },
  /** Small-caps section label */
  eyebrow: { fontFamily: Fonts.sansMedium, fontSize: 11, lineHeight: 14, letterSpacing: 1.6, textTransform: "uppercase" as const },
  /** Run-through "now" exercise — readable across a room */
  display: { fontFamily: Fonts.serif, fontSize: 46, lineHeight: 50, letterSpacing: -1 },
} as const;
