import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SpringDots } from "@/components/spring-dots";
import { Text, useColors } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useClass, useClassItems, useStudios } from "@/lib/data";

/**
 * Run-through / teach mode. Readable across a room: now + next + springs,
 * one giant Next target, no nav bar. Works landscape. Screen stays awake.
 */
export default function RunThrough() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const cls = useClass(id);
  const items = useClassItems(id);
  const studios = useStudios();
  const [i, setI] = useState(0);

  const list = items.data ?? [];
  const brand = studios.data?.find((s) => s.id === cls.data?.studio_id)?.reformer_brand ?? "generic";
  const now = list[i];
  const next = list[i + 1];
  const done = i >= list.length;

  function go(d: 1 | -1) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setI((v) => Math.min(list.length, Math.max(0, v + d)));
  }

  const changeNext = !!now?.springs && !!next?.springs && JSON.stringify(now.springs) !== JSON.stringify(next.springs);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={16}>
          <Text tone="textSecondary">Close</Text>
        </Pressable>
        <Text tone="textSecondary">
          {Math.min(i + 1, list.length)} / {list.length}
        </Text>
      </View>

      {done ? (
        <Pressable style={styles.center} onPress={() => router.replace({ pathname: "/(tabs)/plan/[id]/log", params: { id: id! } })}>
          <Text variant="display" style={{ textAlign: "center" }}>
            That&apos;s the class.
          </Text>
          <Text tone="textSecondary" style={{ textAlign: "center", marginTop: Spacing.md }}>
            Tap to log it and add a note.
          </Text>
        </Pressable>
      ) : (
        <View style={[styles.center, landscape && { flexDirection: "row", gap: Spacing.xl }]}>
          <View style={{ flex: landscape ? 2 : undefined, alignItems: "center" }}>
            {now.block !== "custom" ? (
              <Text tone="textMuted" style={{ textTransform: "uppercase", letterSpacing: 1 }}>
                {now.block.replace("_", "-")}
              </Text>
            ) : null}
            <Text variant="display" style={{ textAlign: "center" }}>
              {now.name}
            </Text>
            <View style={{ height: Spacing.md }} />
            {now.springs ? <SpringDots springs={now.springs} brand={brand} size={22} /> : null}
            {[now.bar && `Bar ${now.bar}`, now.headrest && `Headrest ${now.headrest}`, now.straps && `Straps ${now.straps}`].filter(Boolean).length ? (
              <Text tone="textSecondary" style={{ marginTop: Spacing.sm }}>
                {[now.bar && `Bar ${now.bar}`, now.headrest && `Headrest ${now.headrest}`, now.straps && `Straps ${now.straps}`].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
            {now.cues.filter(Boolean).slice(0, 3).map((cue) => (
              <Text key={cue} variant="heading" tone="textSecondary" style={{ textAlign: "center", marginTop: Spacing.sm }}>
                {cue}
              </Text>
            ))}
            {now.note ? (
              <Text tone="textMuted" style={{ textAlign: "center", marginTop: Spacing.sm }}>
                {now.note}
              </Text>
            ) : null}
          </View>

          <View style={[styles.next, { borderColor: c.border, flex: landscape ? 1 : undefined }]}>
            <Text variant="small" tone="textMuted" style={{ textTransform: "uppercase", letterSpacing: 1 }}>
              Next{changeNext ? " · spring change" : ""}
            </Text>
            <Text variant="heading" numberOfLines={2}>
              {next?.name ?? "Finish"}
            </Text>
            {next?.springs ? <SpringDots springs={next.springs} brand={brand} size={14} /> : null}
          </View>
        </View>
      )}

      <View style={styles.controls}>
        <Pressable onPress={() => go(-1)} disabled={i === 0} style={[styles.back, { opacity: i === 0 ? 0.3 : 1 }]} accessibilityLabel="Previous">
          <Text variant="heading">‹</Text>
        </Pressable>
        {!done ? (
          <Pressable onPress={() => go(1)} style={[styles.nextBtn, { backgroundColor: c.accent }]} accessibilityLabel="Next exercise">
            <Text variant="heading" tone="accentText">
              Next
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  center: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: Spacing.lg },
  next: { alignSelf: "stretch", marginTop: Spacing.xl, padding: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  controls: { flexDirection: "row", gap: Spacing.sm, padding: Spacing.md },
  back: { width: 72, minHeight: 72, alignItems: "center", justifyContent: "center" },
  nextBtn: { flex: 1, minHeight: 72, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
