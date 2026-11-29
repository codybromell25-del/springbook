/**
 * Small set of primitives so every screen reads the same — letterpress edition.
 */
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import type { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Fonts, Radius, Spacing, Type } from "@/constants/theme";
import { useSignedUrl } from "@/lib/data";

export function useColors() {
  return Colors.light; // light only
}

export function Screen({ children, style, padded = true }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; padded?: boolean }>) {
  const c = useColors();
  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: c.background }, style]} edges={["top", "left", "right"]}>
      <View style={[{ flex: 1 }, padded && { paddingHorizontal: Spacing.md }]}>{children}</View>
    </SafeAreaView>
  );
}

type Variant = keyof typeof Type;
type Tone = "text" | "textSecondary" | "textMuted" | "danger" | "accent" | "accentText" | "brass" | "inkText";
export function Text({ variant = "body", tone = "text", style, ...rest }: TextProps & { variant?: Variant; tone?: Tone }) {
  const c = useColors();
  return <RNText {...rest} style={[Type[variant], { color: c[tone] }, style as StyleProp<TextStyle>]} />;
}

/** Small-caps section label, optionally numbered ("01") in brass serif. */
export function Eyebrow({ children, n, style }: PropsWithChildren<{ n?: string; style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  return (
    <View style={[{ flexDirection: "row", alignItems: "baseline", gap: 6 }, style]}>
      {n ? <RNText style={{ fontFamily: Fonts.serif, fontSize: 13, color: c.brass }}>{n}</RNText> : null}
      <RNText style={[Type.eyebrow, { color: c.textMuted }]}>{children}</RNText>
    </View>
  );
}

/** Hairline rule. `ornament` renders a centred ◆ in the rule. */
export function Rule({ ornament, style }: { ornament?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  if (!ornament) return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }, style]} />;
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 10 }, style]}>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />
      <RNText style={{ color: c.brass, fontSize: 9 }}>◆</RNText>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />
    </View>
  );
}

export function Card({ style, ...rest }: ViewProps) {
  const c = useColors();
  return (
    <View
      {...rest}
      style={[{ backgroundColor: c.surface, borderRadius: Radius.md, padding: Spacing.md, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }, style]}
    />
  );
}

export function Button({
  title,
  kind = "primary",
  loading,
  style,
  onPress,
  ...rest
}: PressableProps & { title: string; kind?: "primary" | "accent" | "secondary" | "ghost" | "danger"; loading?: boolean }) {
  const c = useColors();
  const bg = kind === "primary" ? c.ink : kind === "accent" ? c.accent : kind === "secondary" ? c.surface : "transparent";
  const fg = kind === "primary" ? c.inkText : kind === "accent" ? c.accentText : kind === "danger" ? c.danger : kind === "ghost" ? c.accent : c.text;
  const border = kind === "secondary" ? c.border : "transparent";
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={rest.disabled || loading}
      onPress={(e) => {
        Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: pressed || rest.disabled ? 0.55 : 1 },
        style as StyleProp<ViewStyle>,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <RNText style={[styles.buttonLabel, { color: fg }]}>{title}</RNText>}
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.textMuted}
      selectionColor={c.accent}
      {...props}
      style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.border }, props.style]}
    />
  );
}

/** Pill choice chip (apparatus, level, studio…). */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      style={[styles.chip, { backgroundColor: on ? c.ink : "transparent", borderColor: on ? c.ink : c.border }]}
    >
      <RNText style={[Type.bodyStrong, { fontSize: 15, color: on ? c.inkText : c.text }]}>{label}</RNText>
    </Pressable>
  );
}

export function Row({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }, style]} />;
}

export function Spacer({ size = "md" }: { size?: keyof typeof Spacing }) {
  return <View style={{ height: Spacing[size] }} />;
}

/** Screen header: serif title, optional eyebrow above, actions to the right. */
export function Header({ title, eyebrow, left, right }: { title: string; eyebrow?: string; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
      {left || right ? (
        <Row style={{ justifyContent: "space-between", minHeight: 36 }}>
          <View>{left}</View>
          <Row>{right}</Row>
        </Row>
      ) : null}
      {eyebrow ? <Eyebrow style={{ marginTop: left || right ? Spacing.sm : 0 }}>{eyebrow}</Eyebrow> : null}
      <Text variant="title" style={{ marginTop: eyebrow ? 4 : left || right ? Spacing.sm : 0 }}>
        {title}
      </Text>
    </View>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Rule ornament style={{ alignSelf: "stretch", marginBottom: Spacing.lg }} />
      <Text variant="heading" style={{ textAlign: "center" }}>
        {title}
      </Text>
      <Spacer size="sm" />
      <Text tone="textSecondary" style={{ textAlign: "center" }}>
        {body}
      </Text>
      {action ? (
        <>
          <Spacer size="lg" />
          {action}
        </>
      ) : null}
      <Rule ornament style={{ alignSelf: "stretch", marginTop: Spacing.lg }} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 15, letterSpacing: 0.2 },
  input: {
    minHeight: 50,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 16,
    fontFamily: Fonts.sans,
  },
  chip: { paddingHorizontal: Spacing.md, minHeight: 40, justifyContent: "center", borderRadius: Radius.pill, borderWidth: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.lg },
});

/** First photo of an exercise as a square thumbnail (signed URL, 1 h). Renders nothing without media. */
export function ExerciseThumb({ path, size = 44, style }: { path: string | undefined; size?: number; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const url = useSignedUrl(path);
  if (!path) return null;
  return (
    <View style={[{ width: size, height: size, borderRadius: Radius.sm, overflow: "hidden", backgroundColor: c.surfaceSelected }, style]}>
      {url.data ? <Image source={{ uri: url.data }} style={{ width: size, height: size }} contentFit="cover" transition={150} /> : null}
    </View>
  );
}
