/**
 * Spring Notes design tokens.
 * Calm black & white. Greys for structure, ONE accent for the primary action,
 * and spring colours are the only other colour on screen (they carry meaning).
 */
import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#111111",
    textSecondary: "#6B6F76",
    textMuted: "#9AA0A6",
    background: "#FFFFFF",
    surface: "#F5F5F7",
    surfaceSelected: "#E8E8EC",
    border: "#E3E4E8",
    accent: "#111111", // primary action = black on light
    accentText: "#FFFFFF",
    danger: "#C62828",
  },
  dark: {
    text: "#F5F5F7",
    textSecondary: "#A0A4AB",
    textMuted: "#6B6F76",
    background: "#000000",
    surface: "#161618",
    surfaceSelected: "#242428",
    border: "#2A2A2E",
    accent: "#F5F5F7",
    accentText: "#000000",
    danger: "#EF5350",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = Platform.select({
  ios: { sans: "system-ui", rounded: "ui-rounded", mono: "ui-monospace" },
  default: { sans: "normal", rounded: "normal", mono: "monospace" },
});

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const Radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const Type = {
  title: { fontSize: 28, fontWeight: "600" as const, letterSpacing: -0.4 },
  heading: { fontSize: 20, fontWeight: "600" as const, letterSpacing: -0.2 },
  body: { fontSize: 16, fontWeight: "400" as const },
  bodyStrong: { fontSize: 16, fontWeight: "600" as const },
  small: { fontSize: 13, fontWeight: "400" as const },
  /** Run-through "now" exercise — readable across a room */
  display: { fontSize: 44, fontWeight: "700" as const, letterSpacing: -1 },
} as const;
