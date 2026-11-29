import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { DateStepper, TimeChips } from "@/components/schedule-bits";
import { toast } from "@/components/toast";
import { Button, Chip, Eyebrow, Input, Row, Rule, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { formatMoney, useClasses, useStudios, type Apparatus } from "@/lib/data";
import { WEEKDAYS_LONG, WEEKDAYS_SHORT, WEEK_ORDER, dateKey, useEndSlot, useSlot, useUpsertSlot, type Slot } from "@/lib/schedule";

const LENGTHS = [45, 55, 60];
const APPARATUS: { id: Apparatus; label: string }[] = [
  { id: "reformer", label: "Reformer" },
  { id: "mat", label: "Mat" },
];
const toCents = (euros: string) => Math.round(parseFloat(euros.replace(",", ".") || "0") * 100) || 0;

/**
 * Weekly class (slot) form. New: studio · weekday · time · length · apparatus ·
 * title · default plan · pay override · starts on. Editing adds "End this class".
 */
export default function SlotForm() {
  const { id, weekday: weekdayParam, studioId: studioParam } = useLocalSearchParams<{ id?: string; weekday?: string; studioId?: string }>();
  const router = useRouter();
  const existing = useSlot(id);
  if (id && !existing.data) {
    return (
      <Screen>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>Edit weekly class</Eyebrow>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text tone="textSecondary">{existing.isError ? "Couldn't load this class." : "…"}</Text>
      </Screen>
    );
  }
  return <Form key={id ?? "new"} id={id} initial={existing.data} weekdayParam={weekdayParam} studioParam={studioParam} />;
}

function Form({ id, initial, weekdayParam, studioParam }: { id?: string; initial?: Slot; weekdayParam?: string; studioParam?: string }) {
  const router = useRouter();
  const studios = useStudios();
  const classes = useClasses();
  const existing = useSlot(id);
  const upsert = useUpsertSlot();
  const end = useEndSlot();

  const [studioId, setStudioId] = useState<string | null>(initial?.studio_id ?? studioParam ?? null);
  const [weekday, setWeekday] = useState<number>(initial?.weekday ?? (weekdayParam ? Number(weekdayParam) : new Date().getDay()));
  const [time, setTime] = useState(initial ? initial.start_time.slice(0, 5) : "18:00");
  const [length, setLength] = useState(initial?.length_min ?? 55);
  const [apparatus, setApparatus] = useState<Apparatus>(initial?.apparatus ?? "reformer");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [classId, setClassId] = useState<string | null>(initial?.default_class_id ?? null);
  const [pay, setPay] = useState(initial?.pay_cents != null ? String(initial.pay_cents / 100) : "");
  const [startsOn, setStartsOn] = useState(initial?.starts_on ?? dateKey(new Date()));
  const [ending, setEnding] = useState(false);
  const [endsOn, setEndsOn] = useState(dateKey(new Date()));
  const [error, setError] = useState<string | null>(null);

  const chosenStudio = studios.data?.find((s) => s.id === (studioId ?? studios.data?.[0]?.id));
  const canSave = !!chosenStudio && !!time;

  async function save() {
    if (!chosenStudio) return;
    setError(null);
    try {
      await upsert.mutateAsync({
        id,
        studio_id: chosenStudio.id,
        weekday,
        start_time: `${time}:00`,
        length_min: length,
        apparatus,
        title: title.trim() || null,
        default_class_id: classId,
        pay_cents: pay.trim() ? toCents(pay) : null,
        starts_on: startsOn,
        ends_on: existing.data?.ends_on ?? null,
      });
      toast(`${WEEKDAYS_LONG[weekday]} ${time} at ${chosenStudio.name} ${id ? "updated" : "added"}`);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function endClass() {
    if (!id) return;
    setError(null);
    try {
      await end.mutateAsync({ id, endsOn });
      const when = endsOn === dateKey(new Date()) ? "today" : `on ${new Date(endsOn).toLocaleDateString("en-IE", { day: "numeric", month: "short" })}`;
      toast(`${WEEKDAYS_LONG[weekday]} ${time} ends ${when}`, { action: { label: "Undo", onPress: () => end.mutate({ id, endsOn: null }) } });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const payPreview = pay.trim() ? toCents(pay) : chosenStudio?.pay_rate_cents ?? 0;

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>{id ? "Edit weekly class" : "New weekly class"}</Eyebrow>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">
          {WEEKDAYS_LONG[weekday]}s at {time}
        </Text>
        <Text tone="textSecondary" style={{ marginTop: 4 }}>
          {chosenStudio ? `${chosenStudio.name} · ${formatMoney(payPreview, chosenStudio.currency)} a class` : "Pick a studio"}
        </Text>
        <Rule ornament style={{ marginVertical: Spacing.lg }} />

        {!studios.data?.length ? (
          <>
            <Text tone="textSecondary">Add the studio first so pay can be worked out for each class.</Text>
            <Spacer />
            <Button title="Add a studio" onPress={() => router.push("/(tabs)/money/studios")} />
          </>
        ) : (
          <>
            <Eyebrow>Studio</Eyebrow>
            <Spacer size="xs" />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              {studios.data.map((s) => (
                <Chip key={s.id} label={s.name} on={s.id === chosenStudio?.id} onPress={() => setStudioId(s.id)} />
              ))}
            </Row>
            <Spacer size="lg" />

            <Eyebrow>Day</Eyebrow>
            <Spacer size="xs" />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              {WEEK_ORDER.map((d) => (
                <Chip key={d} label={WEEKDAYS_SHORT[d]} on={weekday === d} onPress={() => setWeekday(d)} />
              ))}
            </Row>
            <Spacer size="lg" />

            <Eyebrow>Time</Eyebrow>
            <Spacer size="xs" />
            <TimeChips value={time} onChange={setTime} />
            <Spacer size="lg" />

            <Row style={{ alignItems: "flex-start", gap: Spacing.lg }}>
              <View style={{ flex: 1 }}>
                <Eyebrow>Length</Eyebrow>
                <Spacer size="xs" />
                <Row style={{ flexWrap: "wrap", gap: 6 }}>
                  {LENGTHS.map((l) => (
                    <Chip key={l} label={`${l}`} on={length === l} onPress={() => setLength(l)} />
                  ))}
                </Row>
              </View>
              <View>
                <Eyebrow>Apparatus</Eyebrow>
                <Spacer size="xs" />
                <Row style={{ gap: 6 }}>
                  {APPARATUS.map((a) => (
                    <Chip key={a.id} label={a.label} on={apparatus === a.id} onPress={() => setApparatus(a.id)} />
                  ))}
                </Row>
              </View>
            </Row>
            <Spacer size="lg" />

            <Eyebrow>What the studio calls it</Eyebrow>
            <Spacer size="xs" />
            <Input placeholder="Reformer Flow" value={title} onChangeText={setTitle} autoCapitalize="words" />
            <Spacer size="lg" />

            {classes.data?.length ? (
              <>
                <Eyebrow>Default plan</Eyebrow>
                <Spacer size="xs" />
                <Row style={{ flexWrap: "wrap", gap: 6 }}>
                  <Chip label="None" on={classId === null} onPress={() => setClassId(null)} />
                  {classes.data.slice(0, 12).map((k) => (
                    <Chip key={k.id} label={k.title} on={classId === k.id} onPress={() => setClassId(k.id)} />
                  ))}
                </Row>
                <Spacer size="lg" />
              </>
            ) : null}

            <Eyebrow>Pay for this class</Eyebrow>
            <Spacer size="xs" />
            <Row>
              <Text tone="textSecondary" style={{ width: 24, textAlign: "center" }}>
                €
              </Text>
              <Input placeholder={chosenStudio ? `${chosenStudio.pay_rate_cents / 100} (studio rate)` : "45"} keyboardType="decimal-pad" value={pay} onChangeText={setPay} style={{ flex: 1 }} />
            </Row>
            <Text variant="small" tone="textMuted" style={{ marginTop: 4 }}>
              Leave empty to use the studio rate.
            </Text>
            <Spacer size="lg" />

            <Eyebrow>Starts on</Eyebrow>
            <Spacer size="xs" />
            <DateStepper value={startsOn} onChange={setStartsOn} label="Starts on" />
            <Spacer size="xl" />

            <Button title={id ? "Save changes" : "Add weekly class"} onPress={save} loading={upsert.isPending} disabled={!canSave} style={{ minHeight: 56 }} />
            {error ? (
              <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
                {error}
              </Text>
            ) : null}

            {id ? (
              <>
                <Spacer size="xl" />
                <Rule />
                <Spacer size="lg" />
                {existing.data?.ends_on ? (
                  <>
                    <Text variant="bodyStrong">This class ends on {new Date(existing.data.ends_on).toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" })}.</Text>
                    <Spacer size="sm" />
                    <Button title="Keep it going" kind="secondary" onPress={() => end.mutate({ id, endsOn: null })} loading={end.isPending} />
                  </>
                ) : !ending ? (
                  <Button title="End this class" kind="danger" onPress={() => setEnding(true)} />
                ) : (
                  <>
                    <Eyebrow>Last day</Eyebrow>
                    <Spacer size="xs" />
                    <DateStepper value={endsOn} onChange={setEndsOn} label="Last day" />
                    <Text variant="small" tone="textMuted" style={{ marginTop: Spacing.sm }}>
                      Planned sessions after this day are removed. Taught ones stay.
                    </Text>
                    <Spacer />
                    <Row>
                      <Button title="Not now" kind="ghost" onPress={() => setEnding(false)} style={{ flex: 1 }} />
                      <Button title="End class" kind="danger" onPress={endClass} loading={end.isPending} style={{ flex: 1 }} />
                    </Row>
                  </>
                )}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
