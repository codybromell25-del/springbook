/**
 * Small set of primitives so every screen reads the same.
 */
import * as Haptics from "expo-haptics";
import type { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  useColorScheme,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Radius, Spacing, Type } from "@/constants/theme";

export function useColors() {
  const scheme = useColorScheme();
  return Colors[scheme === "dark" ? "dark" : "light"];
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
export function Text({ variant = "body", tone = "text", style, ...rest }: TextProps & { variant?: Variant; tone?: "text" | "textSecondary" | "textMuted" | "danger" | "accentText" }) {
  const c = useColors();
  return <RNText {...rest} style={[Type[variant], { color: c[tone] }, style as StyleProp<TextStyle>]} />;
}

export function Card({ style, ...rest }: ViewProps) {
  const c = useColors();
  return <View {...rest} style={[{ backgroundColor: c.surface, borderRadius: Radius.md, padding: Spacing.md }, style]} />;
}

export function Button({
  title,
  kind = "primary",
  loading,
  style,
  onPress,
  ...rest
}: PressableProps & { title: string; kind?: "primary" | "secondary" | "ghost" | "danger"; loading?: boolean }) {
  const c = useColors();
  const bg = kind === "primary" ? c.accent : kind === "secondary" ? c.surface : "transparent";
  const fg = kind === "primary" ? c.accentText : kind === "danger" ? c.danger : c.text;
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      disabled={rest.disabled || loading}
      onPress={(e) => {
        Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: pressed || rest.disabled ? 0.6 : 1 },
        style as StyleProp<ViewStyle>,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <RNText style={[Type.bodyStrong, { color: fg }]}>{title}</RNText>}
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.textMuted}
      {...props}
      style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.border }, props.style]}
    />
  );
}

export function Row({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }, style]} />;
}

export function Spacer({ size = "md" }: { size?: keyof typeof Spacing }) {
  return <View style={{ height: Spacing[size] }} />;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text variant="heading" style={{ textAlign: "center" }}>
        {title}
      </Text>
      <Spacer size="sm" />
      <Text tone="textSecondary" style={{ textAlign: "center" }}>
        {body}
      </Text>
      {action ? (
        <>
          <Spacer />
          {action}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    minHeight: 52,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 16,
  },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.xl },
});
