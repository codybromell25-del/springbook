import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { OnboardingStep } from "@/components/onboarding-step";
import { Button, Eyebrow, Row, Rule, Spacer, Text, useColors } from "@/components/ui";
import { Fonts, Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { useStudios } from "@/lib/data";
import { useCreateStarterClass } from "@/lib/data-extra";
import { markOnboarded } from "@/lib/onboarding";

const PREVIEW = ["Footwork: Toes · Heels · Running", "Hundred", "Overhead · Coordination", "Short Spine Massage · Semi Circle", "Elephant · Long Stretch · Knee Stretches", "Mermaid"];

/** Step 3 of 3 — "Here's a class to start from." Creates a real starter class. */
export default function OnboardingClass() {
  const router = useRouter();
  const c = useColors();
  const { session } = useAuth();
  const studios = useStudios();
  const create = useCreateStarterClass();
  const [error, setError] = useState<string | null>(null);
  const studio = studios.data?.[0];

  async function finish(withClass: boolean) {
    try {
      if (withClass) await create.mutateAsync({ studioId: studio?.id ?? null });
      if (session) await markOnboarded(session.user.id);
      router.replace("/(tabs)/home");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <OnboardingStep
      step={3}
      title="Here's a class to start from."
      body={`A classic 55-minute intermediate reformer sequence${studio ? ` at ${studio.name}` : ""}. It's yours — swap exercises, change springs, drag things around.`}
      onSkip={() => finish(false)}
      skipLabel="Skip"
      footer={
        <>
          <Button title="Start" onPress={() => finish(true)} loading={create.isPending} style={{ minHeight: 60 }} />
          <Spacer size="sm" />
          <Text variant="small" tone="textMuted" style={{ textAlign: "center" }}>
            It&apos;ll be waiting on Home under Up next.
          </Text>
        </>
      }
    >
      <Row style={{ alignItems: "baseline", justifyContent: "space-between" }}>
        <Text variant="heading">Classic reformer</Text>
        <Text style={{ fontFamily: Fonts.serif, fontSize: 22 }}>55 min</Text>
      </Row>
      <Text variant="small" tone="textMuted">
        Intermediate · 12 exercises
      </Text>
      <Rule style={{ marginVertical: Spacing.md }} />
      <View style={{ gap: 10 }}>
        {PREVIEW.map((line, i) => (
          <Row key={line} style={{ gap: 12 }}>
            <Text style={{ fontFamily: Fonts.serif, fontSize: 13, color: c.brass, width: 18 }}>{String(i + 1).padStart(2, "0")}</Text>
            <Text style={{ flex: 1 }}>{line}</Text>
          </Row>
        ))}
      </View>
      {error ? (
        <>
          <Spacer />
          <Eyebrow>{error}</Eyebrow>
        </>
      ) : null}
    </OnboardingStep>
  );
}
