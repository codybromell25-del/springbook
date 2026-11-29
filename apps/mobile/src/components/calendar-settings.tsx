/**
 * Settings → Calendar: write-back toggle (device only) and the webcal
 * subscription link (everywhere).
 */
import * as Clipboard from "expo-clipboard";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

import { toast } from "@/components/toast";
import { Button, Card, Row, Rule, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { useStudios } from "@/lib/data";
import { calendarSupported, isCalendarSyncEnabled, removeDeviceCalendar, setCalendarSyncEnabled, syncSessionsToDevice } from "@/lib/device-calendar";
import { GENERATE_DAYS, addDays, feedUrl, startOfDay, useCalendarFeed, useEnsureCalendarFeed, useSessions } from "@/lib/schedule";

export function CalendarSettings() {
  const c = useColors();
  const { session } = useAuth();
  const uid = session?.user.id;
  const studios = useStudios();
  const feed = useCalendarFeed();
  const ensure = useEnsureCalendarFeed();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showHow, setShowHow] = useState(false);

  const range = useMemo(() => {
    const today = startOfDay(new Date());
    return { from: today.toISOString(), to: addDays(today, GENERATE_DAYS).toISOString() };
  }, []);
  const upcoming = useSessions(calendarSupported ? range : undefined);

  useEffect(() => {
    if (uid) isCalendarSyncEnabled(uid).then(setOn);
  }, [uid]);

  async function toggle(value: boolean) {
    if (!uid) return;
    setBusy(true);
    try {
      if (value) {
        const n = await syncSessionsToDevice(upcoming.data ?? [], studios.data ?? []);
        await setCalendarSyncEnabled(uid, true);
        setOn(true);
        toast(n ? `Added ${n} ${n === 1 ? "class" : "classes"} to your calendar` : "Your calendar is up to date");
      } else {
        await setCalendarSyncEnabled(uid, false);
        await removeDeviceCalendar();
        setOn(false);
        toast("Removed the Spring Notes calendar");
      }
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const token = feed.data?.token;
  const url = token ? feedUrl(token) : null;

  async function copy() {
    if (!url) return;
    await Clipboard.setStringAsync(url);
    toast("Link copied");
  }

  return (
    <Card>
      <Text variant="bodyStrong">Calendar</Text>
      {calendarSupported ? (
        <>
          <Row style={{ justifyContent: "space-between", marginTop: Spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Text>Add my schedule to my phone calendar</Text>
              <Text variant="small" tone="textSecondary">
                A &ldquo;Spring Notes&rdquo; calendar with the next six weeks; cancellations update too.
              </Text>
            </View>
            <Switch value={on} onValueChange={toggle} disabled={busy} trackColor={{ true: c.ink, false: c.border }} thumbColor={c.background} accessibilityLabel="Add my schedule to my phone calendar" />
          </Row>
          {on ? (
            <Button
              title="Sync now"
              kind="ghost"
              style={{ alignSelf: "flex-start", paddingHorizontal: 0, minHeight: 36 }}
              loading={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  const n = await syncSessionsToDevice(upcoming.data ?? [], studios.data ?? []);
                  toast(n ? `Added ${n} new` : "Up to date");
                } catch (e) {
                  toast((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          ) : null}
          <Rule style={{ marginVertical: Spacing.sm }} />
        </>
      ) : null}

      <Text style={{ marginTop: calendarSupported ? 0 : Spacing.sm }}>Subscribe in Google / Apple Calendar</Text>
      <Text variant="small" tone="textSecondary">
        A private link your calendar app refreshes on its own. Anyone with the link can see your schedule.
      </Text>
      <Spacer size="sm" />
      {url ? (
        <>
          <Pressable onPress={copy} accessibilityRole="button" accessibilityLabel="Copy subscription link" style={[styles.urlBox, { borderColor: c.border, backgroundColor: c.background }]}>
            <Text selectable numberOfLines={2} style={{ fontFamily: Fonts.sans, fontSize: 12, color: c.textSecondary }}>
              {url}
            </Text>
          </Pressable>
          <Spacer size="sm" />
          <Row>
            <Button title="Copy link" kind="secondary" style={{ flex: 1, minHeight: 44 }} onPress={copy} />
            <Button title={showHow ? "Hide" : "How to add"} kind="ghost" style={{ flex: 1, minHeight: 44 }} onPress={() => setShowHow((v) => !v)} />
          </Row>
          {showHow ? (
            <View style={{ marginTop: Spacing.sm, gap: 6 }}>
              <Text variant="small" tone="textSecondary">
                <Text variant="small" style={{ fontFamily: Fonts.sansSemiBold }}>Google Calendar</Text> (on the web): Other calendars → + → From URL → paste the link.
              </Text>
              <Text variant="small" tone="textSecondary">
                <Text variant="small" style={{ fontFamily: Fonts.sansSemiBold }}>Apple Calendar</Text> on Mac: File → New Calendar Subscription. On iPhone: Settings → Apps → Calendar → Accounts → Add Account → Other → Add Subscribed Calendar.
              </Text>
              <Text variant="small" tone="textMuted">
                Calendar apps refresh subscriptions every few hours.
              </Text>
            </View>
          ) : null}
        </>
      ) : (
        <Button title="Create my calendar link" kind="secondary" onPress={() => ensure.mutate(undefined, { onError: (e) => toast(e.message) })} loading={ensure.isPending || feed.isLoading} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  urlBox: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 6, paddingHorizontal: Spacing.sm + 4, paddingVertical: Spacing.sm },
});
