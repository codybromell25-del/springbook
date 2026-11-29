import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SpringDots } from "@/components/spring-dots";
import { Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { useClass, useClassItems, useStudios } from "@/lib/data";

function mmss(sec: number) {
  const s = Math.max(0, sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Run-through / teach mode. Readable across a room: now + next + springs.
 * Tap the right 60% of the screen for Next, the left 40% for Back (buttons too).
 * Landscape: two columns, now | next, with larger cues. Optional per-exercise
 * countdown (Timer) with a gentle haptic at 0:30 and 0:00 — no auto-advance.
 */
export default function RunThrough() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { id, sessionId } = useLocalSearchParams<{ id: string; sessionId?: string }>();
  const router = useRouter();
  const c = useColors();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const cls = useClass(id);
  const items = useClassItems(id);
  const studios = useStudios();
  const [i, setI] = useState(0);
  const [timerOn, setTimerOn] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  const lastRemaining = useRef<number | null>(null);

  const list = items.data ?? [];
  const brand = studios.data?.find((s) => s.id === cls.data?.studio_id)?.reformer_brand ?? "generic";
  const now = list[i];
  const next = list[i + 1];
  const done = i >= list.length;

  // Tick four times a second while the timer runs; the haptic fires on the 30 s and 0 s crossings.
  useEffect(() => {
    if (!timerOn || !now || startedAt === null) return;
    const duration = now.duration_sec;
    const t = setInterval(() => {
      const r = Math.max(0, duration - Math.round((Date.now() - startedAt) / 1000));
      const last = lastRemaining.current;
      if (last !== null && ((r <= 30 && last > 30) || (r === 0 && last > 0))) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      lastRemaining.current = r;
      setRemaining(r);
      if (r === 0) clearInterval(t);
    }, 250);
    return () => clearInterval(t);
  }, [timerOn, now, startedAt]);

  function go(d: 1 | -1) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const target = Math.min(list.length, Math.max(0, i + d));
    setI(target);
    lastRemaining.current = null;
    setStartedAt(Date.now());
    setRemaining(list[target]?.duration_sec ?? 0);
  }

  function toggleTimer() {
    Haptics.selectionAsync();
    lastRemaining.current = null;
    setStartedAt(Date.now());
    setRemaining(now?.duration_sec ?? 0);
    setTimerOn((v) => !v);
  }

  const changeNext = !!now?.springs && !!next?.springs && JSON.stringify(now.springs) !== JSON.stringify(next.springs);
  const setupLine = now ? [now.bar && `Bar ${now.bar}`, now.headrest && `Headrest ${now.headrest}`, now.straps && `Straps ${now.straps}`].filter(Boolean).join(" · ") : "";
  const cueSize = landscape ? 30 : 22;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={16}>
          <Text tone="textSecondary">Close</Text>
        </Pressable>
        <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.md }}>
          {!done ? (
            <Pressable
              onPress={toggleTimer}
              hitSlop={10}
              accessibilityRole="switch"
              accessibilityState={{ checked: timerOn }}
              style={[styles.toggle, { borderColor: timerOn ? c.ink : c.border, backgroundColor: timerOn ? c.ink : "transparent" }]}
            >
              <Text variant="small" style={{ color: timerOn ? c.inkText : c.textSecondary, fontFamily: Fonts.sansSemiBold }}>
                {timerOn ? mmss(remaining) : "Timer"}
              </Text>
            </Pressable>
          ) : null}
          <Text tone="textSecondary">
            {Math.min(i + 1, list.length)} / {list.length}
          </Text>
        </View>
      </View>

      {done ? (
        <Pressable style={styles.center} onPress={() => router.replace({ pathname: "/(tabs)/plan/[id]/log", params: sessionId ? { id: id!, sessionId } : { id: id! } })}>
          <Text variant="display" style={{ textAlign: "center" }}>
            That&apos;s the class.
          </Text>
          <Text tone="textSecondary" style={{ textAlign: "center", marginTop: Spacing.md }}>
            Tap to log it and add a note.
          </Text>
        </Pressable>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={[styles.center, landscape && { flexDirection: "row", alignItems: "stretch", gap: Spacing.xl }]}>
            <View style={{ flex: landscape ? 3 : undefined, alignItems: "center", justifyContent: "center" }}>
              {now.block !== "custom" ? (
                <Text tone="textMuted" style={{ textTransform: "uppercase", letterSpacing: 1 }}>
                  {now.block.replace("_", "-")}
                </Text>
              ) : null}
              <Text variant="display" style={{ textAlign: "center" }}>
                {now.name}
              </Text>
              {timerOn ? (
                <Text variant="numeral" tone={remaining <= 30 ? "danger" : "textSecondary"} style={{ marginTop: Spacing.sm }}>
                  {mmss(remaining)}
                </Text>
              ) : null}
              <View style={{ height: Spacing.md }} />
              {now.springs ? <SpringDots springs={now.springs} brand={brand} size={22} /> : null}
              {setupLine ? (
                <Text tone="textSecondary" style={{ marginTop: Spacing.sm }}>
                  {setupLine}
                </Text>
              ) : null}
              {now.cues.filter(Boolean).slice(0, 3).map((cue) => (
                <Text key={cue} variant="heading" tone="textSecondary" style={{ textAlign: "center", marginTop: Spacing.sm, fontSize: cueSize, lineHeight: cueSize + 6 }}>
                  {cue}
                </Text>
              ))}
              {now.note ? (
                <Text tone="textMuted" style={{ textAlign: "center", marginTop: Spacing.sm }}>
                  {now.note}
                </Text>
              ) : null}
            </View>

            <View style={[styles.next, { borderColor: c.border }, landscape && styles.nextLandscape]}>
              <Text variant="small" tone="textMuted" style={{ textTransform: "uppercase", letterSpacing: 1 }}>
                Next{changeNext ? " · spring change" : ""}
              </Text>
              <Text variant="heading" numberOfLines={landscape ? 4 : 2} style={landscape && { fontSize: 32, lineHeight: 36 }}>
                {next?.name ?? "Finish"}
              </Text>
              {next?.springs ? <SpringDots springs={next.springs} brand={brand} size={landscape ? 18 : 14} /> : null}
              {landscape && next?.cues[0] ? (
                <Text tone="textSecondary" style={{ marginTop: Spacing.sm }}>
                  {next.cues[0]}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Invisible tap zones: left 40% back, right 60% next. */}
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <View style={{ flex: 1, flexDirection: "row" }}>
              <Pressable style={{ flex: 4 }} onPress={() => (i > 0 ? go(-1) : null)} accessibilityLabel="Previous exercise" />
              <Pressable style={{ flex: 6 }} onPress={() => go(1)} accessibilityLabel="Next exercise" />
            </View>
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
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  toggle: { paddingHorizontal: Spacing.sm + 4, minHeight: 30, minWidth: 64, alignItems: "center", justifyContent: "center", borderRadius: Radius.pill, borderWidth: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: Spacing.lg },
  next: { alignSelf: "stretch", marginTop: Spacing.xl, padding: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  nextLandscape: { flex: 2, marginTop: 0, borderTopWidth: 0, borderLeftWidth: StyleSheet.hairlineWidth, justifyContent: "center", paddingLeft: Spacing.lg },
  controls: { flexDirection: "row", gap: Spacing.sm, padding: Spacing.md },
  back: { width: 72, minHeight: 72, alignItems: "center", justifyContent: "center" },
  nextBtn: { flex: 1, minHeight: 72, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
