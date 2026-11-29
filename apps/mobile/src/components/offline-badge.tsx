/**
 * Reassuring offline pill. Only renders when the phone has no connection:
 * everything still saves locally and syncs when the network returns.
 */
import { useNetworkState } from "expo-network";
import { StyleSheet, View } from "react-native";

import { Text, useColors } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";

export function useIsOffline() {
  const state = useNetworkState();
  return state.isConnected === false || state.isInternetReachable === false;
}

export function OfflineBadge() {
  const c = useColors();
  const offline = useIsOffline();
  if (!offline) return null;
  return (
    <View style={[styles.pill, { borderColor: c.border, backgroundColor: c.surface }]} accessibilityRole="text">
      <View style={[styles.dot, { backgroundColor: c.textMuted }]} />
      <Text variant="small" tone="textSecondary">
        Offline — saved on this phone, will sync
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: Spacing.sm,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
