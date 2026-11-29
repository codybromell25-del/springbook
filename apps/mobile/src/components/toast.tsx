/**
 * Tiny global toast. No store library: a module-level emitter + a hook.
 * `toast("Removed Elephant", { action: { label: "Undo", onPress } })`
 * Mount `<ToastHost />` once (inside the tabs layout) above the navigator.
 */
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";

export type ToastAction = { label: string; onPress: () => void };
export type ToastOptions = { action?: ToastAction; duration?: number };
export type ToastItem = { id: number; message: string; action?: ToastAction; duration: number };

type Listener = (t: ToastItem | null) => void;
const listeners = new Set<Listener>();
let current: ToastItem | null = null;
let seq = 0;

function emit() {
  for (const l of listeners) l(current);
}

/** Show a toast. Only one is visible at a time; a new one replaces the old. */
export function toast(message: string, opts: ToastOptions = {}) {
  current = { id: ++seq, message, action: opts.action, duration: opts.duration ?? (opts.action ? 6000 : 3000) };
  emit();
  return current.id;
}

export function dismissToast(id?: number) {
  if (id !== undefined && current?.id !== id) return;
  current = null;
  emit();
}

export function useToast() {
  const [t, setT] = useState<ToastItem | null>(current);
  useEffect(() => {
    listeners.add(setT);
    return () => {
      listeners.delete(setT);
    };
  }, []);
  return t;
}

/** Renders the active toast above the tab bar. Mount once. */
export function ToastHost({ bottomOffset = 64 }: { bottomOffset?: number }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const t = useToast();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!t) return;
    timer.current = setTimeout(() => dismissToast(t.id), t.duration);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [t]);

  if (!t) return null;
  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: bottomOffset + insets.bottom }]}>
      <Animated.View
        key={t.id}
        entering={FadeInDown.duration(180)}
        exiting={FadeOutDown.duration(160)}
        style={[styles.toast, { backgroundColor: c.ink }]}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
      >
        <Text tone="inkText" numberOfLines={2} style={{ flex: 1 }}>
          {t.message}
        </Text>
        {t.action ? (
          <Pressable
            onPress={() => {
              const a = t.action;
              dismissToast(t.id);
              a?.onPress();
            }}
            hitSlop={10}
            accessibilityRole="button"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text variant="bodyStrong" tone="inkText" style={{ textDecorationLine: "underline" }}>
              {t.action.label}
            </Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => dismissToast(t.id)} hitSlop={10} accessibilityLabel="Dismiss" style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
          <Text tone="inkText" style={{ opacity: 0.6 }}>
            ×
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: Spacing.md, zIndex: 1000, elevation: 10 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    width: "100%",
    maxWidth: 480,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderRadius: Radius.md,
  },
});
