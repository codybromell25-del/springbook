/**
 * One-line confirmation banner ("Logged. Studio Nine now owes you €135.").
 * In-memory only: call showBanner() from anywhere, mount <Banner /> where it
 * should appear. Clears itself after a few seconds or on tap.
 */
import { useEffect, useState } from "react";
import { Pressable, StyleSheet } from "react-native";

import { Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";

type Listener = (message: string | null) => void;
const listeners = new Set<Listener>();
let current: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

export function showBanner(message: string, ms = 6000) {
  current = message;
  for (const l of listeners) l(current);
  if (timer) clearTimeout(timer);
  timer = setTimeout(hideBanner, ms);
}

export function hideBanner() {
  current = null;
  if (timer) clearTimeout(timer);
  timer = null;
  for (const l of listeners) l(null);
}

export function Banner() {
  const c = useColors();
  const [message, setMessage] = useState<string | null>(current);
  useEffect(() => {
    listeners.add(setMessage);
    return () => {
      listeners.delete(setMessage);
    };
  }, []);
  if (!message) return null;
  return (
    <Pressable onPress={hideBanner} accessibilityRole="alert" style={[styles.wrap, { backgroundColor: c.ink }]}>
      <Text variant="small" tone="inkText" style={{ fontSize: 14, lineHeight: 20 }}>
        {message}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: Spacing.md, paddingVertical: 12, borderRadius: Radius.md, marginBottom: Spacing.md },
});
