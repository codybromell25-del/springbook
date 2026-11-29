import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { DateStepper, StatusPill, TimeChips } from "@/components/schedule-bits";
import { toast } from "@/components/toast";
import { Button, Chip, Eyebrow, Input, Row, Rule, Screen, Spacer, Text } from "@/components/ui";
import { Fonts, Spacing } from "@/constants/theme";
import { formatMoney, useClasses, useStudios } from "@/lib/data";
import { CANCEL_REASONS, combineLocal, dateKey, hhmm, sessionDate, useAddOneOffSession, useDeleteSession, useSession, useSetSessionStatus, useUpdateSession } from "@/lib/schedule";

const LENGTHS = [45, 55, 60];
const toCents = (euros: string) => Math.round(parseFloat(euros.replace(",", ".") || "0") * 100) || 0;

/** A session sheet: details + Mark taught / Cancelled / Covered / Open plan / Swap plan. With `date` instead of `id`, it adds a one-off. */
export default function SessionSheet() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  if (!id) return <NewOneOff date={date} />;
  return <ExistingSession id={id} />;
}

function ExistingSession({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession(id);
  const studios = useStudios();
  const classes = useClasses();
  const setStatus = useSetSessionStatus();
  const update = useUpdateSession();
  const remove = useDeleteSession();
  const [mode, setMode] = useState<"none" | "taught" | "cancel" | "swap">("none");
  const [fee, setFee] = useState("");
  const [reason, setReason] = useState<string | null>(null);
  const [headcount, setHeadcount] = useState("");
  const [worked, setWorked] = useState("");
  const [error, setError] = useState<string | null>(null);

  const s = session.data;
  const studio = studios.data?.find((x) => x.id === s?.studio_id);
  const cls = classes.data?.find((k) => k.id === s?.class_id);
  const d = s ? sessionDate(s) : new Date();
  const title = s?.title || cls?.title || "Class";
  const when = d.toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" });

  async function run(fn: () => Promise<unknown>, msg: string) {
    setError(null);
    try {
      await fn();
      toast(msg);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function markTaught() {
    if (!s) return;
    if (s.class_id) {
      router.push({ pathname: "/(tabs)/plan/[id]/log", params: { id: s.class_id, sessionId: s.id } });
      return;
    }
    setMode("taught");
  }

  if (!s) {
    return (
      <Screen>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>Session</Eyebrow>
          <Button title="Close" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text tone="textSecondary">{session.isError ? "Couldn't load this session." : "…"}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>{when}</Eyebrow>
          <Button title="Close" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Row style={{ alignItems: "flex-start", justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <Text variant="title">{title}</Text>
            <Text tone="textSecondary" style={{ marginTop: 4 }}>
              {hhmm(d)} · {s.length_min} min · {studio?.name ?? "Studio"}
            </Text>
          </View>
          <StatusPill status={s.status} />
        </Row>
        <Spacer />
        <Row style={{ alignItems: "baseline", gap: Spacing.md }}>
          <Text style={{ fontFamily: Fonts.serif, fontSize: 36, lineHeight: 40 }}>
            {s.status === "cancelled" ? formatMoney(s.cancellation_fee_cents, s.currency) : s.status === "covered" ? formatMoney(0, s.currency) : formatMoney(s.pay_cents, s.currency)}
          </Text>
          <Text tone="textSecondary">
            {s.status === "planned" ? "expected" : s.status === "taught" ? (s.paid_at ? "paid" : s.invoice_id ? "invoiced" : "owed") : s.status === "cancelled" ? `cancellation fee${s.cancelled_reason ? ` · ${s.cancelled_reason}` : ""}` : "covered — no pay"}
          </Text>
        </Row>
        {cls ? (
          <Text variant="small" tone="textMuted" style={{ marginTop: 4 }}>
            Plan: {cls.title}
          </Text>
        ) : null}
        <Rule ornament style={{ marginVertical: Spacing.lg }} />

        {mode === "none" ? (
          <View style={{ gap: Spacing.sm }}>
            {s.status !== "taught" ? <Button title="Mark taught" onPress={markTaught} style={{ minHeight: 56 }} /> : null}
            {s.status !== "cancelled" ? <Button title="Cancelled" kind="secondary" onPress={() => setMode("cancel")} /> : null}
            {s.status !== "covered" ? (
              <Button title="Someone covered" kind="secondary" onPress={() => run(() => setStatus.mutateAsync({ id: s.id, status: "covered" }), `${title} marked covered`)} loading={setStatus.isPending} />
            ) : null}
            <Rule style={{ marginVertical: Spacing.sm }} />
            {s.class_id ? <Button title="Open class plan" kind="secondary" onPress={() => router.push({ pathname: "/(tabs)/plan/[id]", params: { id: s.class_id! } })} /> : null}
            {classes.data?.length ? <Button title={s.class_id ? "Swap plan" : "Pick a plan"} kind="ghost" onPress={() => setMode("swap")} /> : null}
            {s.status !== "planned" && !s.invoice_id ? (
              <Button title="Back to planned" kind="ghost" onPress={() => run(() => setStatus.mutateAsync({ id: s.id, status: "planned" }), `${title} back to planned`)} />
            ) : null}
            {s.status === "planned" && !s.slot_id ? (
              <Button title="Remove this one-off" kind="danger" onPress={() => run(() => remove.mutateAsync(s.id), `${title} removed`)} />
            ) : null}
          </View>
        ) : null}

        {mode === "taught" ? (
          <>
            <Eyebrow>How many people?</Eyebrow>
            <Spacer size="xs" />
            <Input keyboardType="number-pad" value={headcount} onChangeText={setHeadcount} placeholder="8" autoFocus />
            <Spacer />
            <Eyebrow>Note (optional)</Eyebrow>
            <Spacer size="xs" />
            <Input multiline value={worked} onChangeText={setWorked} placeholder="Flow felt good" style={{ minHeight: 72, paddingTop: Spacing.sm }} />
            <Spacer size="lg" />
            <Button
              title={`Taught · ${formatMoney(s.pay_cents, s.currency)} owed by ${studio?.name ?? "studio"}`}
              onPress={() =>
                run(
                  () => setStatus.mutateAsync({ id: s.id, status: "taught", scheduled_at: s.scheduled_at, headcount: headcount ? parseInt(headcount, 10) : null, what_worked: worked.trim() || null }),
                  `Taught. ${studio?.name ?? "Studio"} owes you ${formatMoney(s.pay_cents, s.currency)}.`
                )
              }
              loading={setStatus.isPending}
              style={{ minHeight: 56 }}
            />
            <Spacer size="sm" />
            <Button title="Back" kind="ghost" onPress={() => setMode("none")} />
          </>
        ) : null}

        {mode === "cancel" ? (
          <>
            <Eyebrow>Why?</Eyebrow>
            <Spacer size="xs" />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              {CANCEL_REASONS.map((r) => (
                <Chip key={r} label={r} on={reason === r} onPress={() => setReason(r)} />
              ))}
            </Row>
            <Spacer size="lg" />
            <Eyebrow>Cancellation fee (optional)</Eyebrow>
            <Spacer size="xs" />
            <Row>
              <Text tone="textSecondary" style={{ width: 24, textAlign: "center" }}>
                €
              </Text>
              <Input placeholder="0" keyboardType="decimal-pad" value={fee} onChangeText={setFee} style={{ flex: 1 }} />
            </Row>
            <Text variant="small" tone="textMuted" style={{ marginTop: 4 }}>
              If the studio pays a late-cancel fee, put it here and it goes on the invoice.
            </Text>
            <Spacer size="lg" />
            <Button
              title={fee.trim() && toCents(fee) ? `Cancelled · ${formatMoney(toCents(fee), s.currency)} fee` : "Cancelled · no fee"}
              onPress={() =>
                run(
                  () => setStatus.mutateAsync({ id: s.id, status: "cancelled", cancellation_fee_cents: fee.trim() ? toCents(fee) : 0, cancelled_reason: reason }),
                  `${title} cancelled${fee.trim() && toCents(fee) ? ` · ${formatMoney(toCents(fee), s.currency)} fee` : ""}`
                )
              }
              loading={setStatus.isPending}
              style={{ minHeight: 56 }}
            />
            <Spacer size="sm" />
            <Button title="Back" kind="ghost" onPress={() => setMode("none")} />
          </>
        ) : null}

        {mode === "swap" ? (
          <>
            <Eyebrow>Plan for this session only</Eyebrow>
            <Spacer size="xs" />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              <Chip label="None" on={s.class_id === null} onPress={() => run(() => update.mutateAsync({ id: s.id, class_id: null }), "Plan removed from this session")} />
              {(classes.data ?? []).map((k) => (
                <Chip key={k.id} label={k.title} on={s.class_id === k.id} onPress={() => run(() => update.mutateAsync({ id: s.id, class_id: k.id }), `Using ${k.title} for this session`)} />
              ))}
            </Row>
            <Spacer size="lg" />
            <Button title="Back" kind="ghost" onPress={() => setMode("none")} />
          </>
        ) : null}

        {error ? (
          <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
            {error}
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

/** Add a one-off (cover, extra class) on a given day. */
function NewOneOff({ date }: { date?: string }) {
  const router = useRouter();
  const studios = useStudios();
  const classes = useClasses();
  const add = useAddOneOffSession();
  const [studioId, setStudioId] = useState<string | null>(null);
  const [day, setDay] = useState(date ?? dateKey(new Date()));
  const [time, setTime] = useState("18:00");
  const [length, setLength] = useState(55);
  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState<string | null>(null);
  const [pay, setPay] = useState("");
  const [error, setError] = useState<string | null>(null);

  const studio = studios.data?.find((s) => s.id === (studioId ?? studios.data?.[0]?.id));

  async function save() {
    if (!studio) return;
    setError(null);
    try {
      await add.mutateAsync({ studio, scheduled_at: combineLocal(day, time), length_min: length, title: title.trim() || null, class_id: classId, pay_cents: pay.trim() ? toCents(pay) : undefined });
      toast(`${new Date(day).toLocaleDateString("en-IE", { weekday: "long" })} ${time} at ${studio.name} added`);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Spacing.xxl }} showsVerticalScrollIndicator={false}>
        <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
          <Eyebrow>One-off class</Eyebrow>
          <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
        </Row>
        <Text variant="title">Add a class</Text>
        <Text tone="textSecondary" style={{ marginTop: 4 }}>
          A cover or an extra class that isn&apos;t part of your weekly timetable.
        </Text>
        <Rule ornament style={{ marginVertical: Spacing.lg }} />

        {!studios.data?.length ? (
          <>
            <Text tone="textSecondary">Add the studio first so pay can be worked out.</Text>
            <Spacer />
            <Button title="Add a studio" onPress={() => router.push("/(tabs)/money/studios")} />
          </>
        ) : (
          <>
            <Eyebrow>Studio</Eyebrow>
            <Spacer size="xs" />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              {studios.data.map((s) => (
                <Chip key={s.id} label={s.name} on={s.id === studio?.id} onPress={() => setStudioId(s.id)} />
              ))}
            </Row>
            <Spacer size="lg" />
            <Eyebrow>Day</Eyebrow>
            <Spacer size="xs" />
            <DateStepper value={day} onChange={setDay} label="Day" />
            <Spacer size="lg" />
            <Eyebrow>Time</Eyebrow>
            <Spacer size="xs" />
            <TimeChips value={time} onChange={setTime} />
            <Spacer size="lg" />
            <Eyebrow>Length</Eyebrow>
            <Spacer size="xs" />
            <Row style={{ gap: 6 }}>
              {LENGTHS.map((l) => (
                <Chip key={l} label={`${l}`} on={length === l} onPress={() => setLength(l)} />
              ))}
            </Row>
            <Spacer size="lg" />
            <Eyebrow>Title (optional)</Eyebrow>
            <Spacer size="xs" />
            <Input placeholder="Cover for Aoife" value={title} onChangeText={setTitle} autoCapitalize="sentences" />
            <Spacer size="lg" />
            {classes.data?.length ? (
              <>
                <Eyebrow>Plan</Eyebrow>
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
            <Eyebrow>Pay</Eyebrow>
            <Spacer size="xs" />
            <Row>
              <Text tone="textSecondary" style={{ width: 24, textAlign: "center" }}>
                €
              </Text>
              <Input placeholder={studio ? `${studio.pay_rate_cents / 100} (studio rate)` : "45"} keyboardType="decimal-pad" value={pay} onChangeText={setPay} style={{ flex: 1 }} />
            </Row>
            <Spacer size="xl" />
            <Button title="Add class" onPress={save} loading={add.isPending} disabled={!studio} style={{ minHeight: 56 }} />
            {error ? (
              <Text variant="small" tone="danger" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
                {error}
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
