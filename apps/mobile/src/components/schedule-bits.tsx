/**
 * Small pieces shared by the schedule screens: status pill, date stepper,
 * time chips, session row. All work on web too (no native pickers).
 */
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";

import { Chip, Row, Text, useColors } from "@/components/ui";
import { Fonts, Radius, Spacing } from "@/constants/theme";
import { formatMoney, type SessionStatus, type Studio } from "@/lib/data";
import { addDays, dateKey, hhmm, parseDateKey, sessionDate, statusLabel, type Session } from "@/lib/schedule";

export function StatusPill({ status }: { status: SessionStatus }) {
  const c = useColors();
  const filled = status === "taught";
  const muted = status === "cancelled" || status === "covered";
  return (
    <View
      style={[
        styles.pill,
        { borderColor: filled ? c.ink : c.border, backgroundColor: filled ? c.ink : "transparent" },
      ]}
      accessibilityLabel={statusLabel(status)}
    >
      <Text variant="small" style={{ fontFamily: Fonts.sansMedium, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", color: filled ? c.inkText : muted ? c.textMuted : c.textSecondary }}>
        {statusLabel(status)}
      </Text>
    </View>
  );
}

/** ‹ Tue 2 Dec › with a Today shortcut. Value is a local YYYY-MM-DD key. */
export function DateStepper({ value, onChange, label }: { value: string; onChange: (key: string) => void; label?: string }) {
  const c = useColors();
  const d = parseDateKey(value);
  const today = dateKey(new Date());
  const pretty = d.toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short" });
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Row style={{ gap: 2 }}>
        <Pressable onPress={() => onChange(dateKey(addDays(d, -1)))} hitSlop={8} accessibilityLabel={`${label ?? "Date"} previous day`} style={styles.arrow}>
          <Ionicons name="chevron-back" size={18} color={c.text} />
        </Pressable>
        <Text variant="bodyStrong" style={{ minWidth: 110, textAlign: "center" }}>
          {pretty}
        </Text>
        <Pressable onPress={() => onChange(dateKey(addDays(d, 1)))} hitSlop={8} accessibilityLabel={`${label ?? "Date"} next day`} style={styles.arrow}>
          <Ionicons name="chevron-forward" size={18} color={c.text} />
        </Pressable>
      </Row>
      {value !== today ? (
        <Pressable onPress={() => onChange(today)} hitSlop={8}>
          <Text variant="small" tone="textSecondary" style={{ textDecorationLine: "underline" }}>
            Today
          </Text>
        </Pressable>
      ) : (
        <Text variant="small" tone="textMuted">
          Today
        </Text>
      )}
    </Row>
  );
}

const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 06 … 21
const MINUTES = ["00", "15", "30", "45"];

/** Hour chips + minute chips. Value "HH:MM". */
export function TimeChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value.split(":");
  return (
    <View style={{ gap: Spacing.sm }}>
      <Row style={{ flexWrap: "wrap", gap: 6 }}>
        {HOURS.map((hour) => {
          const hh = String(hour).padStart(2, "0");
          return <Chip key={hh} label={hh} on={h === hh} onPress={() => onChange(`${hh}:${m ?? "00"}`)} />;
        })}
      </Row>
      <Row style={{ flexWrap: "wrap", gap: 6 }}>
        {MINUTES.map((mm) => (
          <Chip key={mm} label={`:${mm}`} on={m === mm} onPress={() => onChange(`${h}:${mm}`)} />
        ))}
      </Row>
    </View>
  );
}

/** One session line: time · title · studio · pay · status. */
export function SessionRow({ session, studio, className, onPress }: { session: Session; studio?: Studio; className?: string; onPress: () => void }) {
  const c = useColors();
  const d = sessionDate(session);
  const title = session.title || className || "Class";
  const dim = session.status === "cancelled" || session.status === "covered";
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${hhmm(d)} ${title}`} style={({ pressed }) => [styles.row, { borderBottomColor: c.border, opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ fontFamily: Fonts.serif, fontSize: 20, width: 58, color: dim ? c.textMuted : c.text }}>{hhmm(d)}</Text>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1} style={{ color: dim ? c.textMuted : c.text, textDecorationLine: session.status === "cancelled" ? "line-through" : "none" }}>
          {title}
        </Text>
        <Text variant="small" tone="textMuted" numberOfLines={1}>
          {studio?.name ?? "Studio"} · {session.length_min} min · {session.status === "cancelled" ? (session.cancellation_fee_cents ? `${formatMoney(session.cancellation_fee_cents, session.currency)} fee` : "no fee") : session.status === "covered" ? "no pay" : formatMoney(session.pay_cents, session.currency)}
        </Text>
      </View>
      <StatusPill status={session.status} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 8, minHeight: 22, justifyContent: "center", borderRadius: Radius.pill, borderWidth: 1 },
  arrow: { minWidth: 32, minHeight: 36, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
