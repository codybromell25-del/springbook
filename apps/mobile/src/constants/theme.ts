/**
 * Spring Notes design tokens — editorial letterpress.
 * Mirrors packages/shared/src/theme.ts. Cream paper, deep ink, Instrument Serif for
 * for headings and numbers, Instrument Sans for UI, small-caps eyebrows, hairline
 * rules, one terracotta accent. Spring colours are the only other colour.
 */
export const Colors = {
  light: {
    text: "#1C1A17",
    textSecondary: "#5B564D",
    textMuted: "#948C7E",
    background: "#F4EFE6",
    surface: "#ECE5D6",
    surfaceSelected: "#E2D9C6",
    border: "#D6CCB9",
    accent: "#B4533A",
    accentText: "#F8F3EA",
    ink: "#1C1A17", // primary button fill
    inkText: "#F4EFE6",
    brass: "#A67F3C",
    danger: "#9C2F2F",
  },
  dark: {
    text: "#F1EAD9",
    textSecondary: "#B8AF9E",
    textMuted: "#7D7566",
    background: "#161411",
    surface: "#201D18",
    surfaceSelected: "#2A261F",
    border: "#35302A",
    accent: "#D9775C",
    accentText: "#1A1512",
    ink: "#F1EAD9",
    inkText: "#161411",
    brass: "#C9A35E",
    danger: "#E06B6B",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = {
  /** Display face — Instrument Serif (SIL OFL). Swap for Eighties Comeback if licensed later. */
  serif: "InstrumentSerif_400Regular",
  serifRegular: "InstrumentSerif_400Regular",
  serifStrong: "InstrumentSerif_400Regular",
  serifItalic: "InstrumentSerif_400Regular_Italic",
  sans: "InstrumentSans_400Regular",
  sansMedium: "InstrumentSans_500Medium",
  sansSemiBold: "InstrumentSans_600SemiBold",
} as const;

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const Radius = { sm: 4, md: 8, lg: 12, pill: 999 } as const;

export const Type = {
  title: { fontFamily: Fonts.serif, fontSize: 38, lineHeight: 40, letterSpacing: -0.4 },
  heading: { fontFamily: Fonts.serif, fontSize: 25, lineHeight: 28, letterSpacing: -0.2 },
  /** Big numbers (money, counters) */
  numeral: { fontFamily: Fonts.serif, fontSize: 34, lineHeight: 36, letterSpacing: -0.5 },
  body: { fontFamily: Fonts.sans, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: Fonts.sansSemiBold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 18 },
  /** Small-caps section label */
  eyebrow: { fontFamily: Fonts.sansMedium, fontSize: 11, lineHeight: 14, letterSpacing: 1.6, textTransform: "uppercase" as const },
  /** Run-through "now" exercise — readable across a room */
  display: { fontFamily: Fonts.serif, fontSize: 52, lineHeight: 54, letterSpacing: -0.8 },
} as const;
