import { useRouter } from "expo-router";
import { useState } from "react";

import { OnboardingStep } from "@/components/onboarding-step";
import { Button, Eyebrow, Input, Spacer } from "@/components/ui";
import { useProfile, useUpdateProfile } from "@/lib/data";

/** Step 1 of 3 — "What should we call you?" Saves profiles.full_name. */
export default function OnboardingName() {
  const router = useRouter();
  const profile = useProfile();
  const update = useUpdateProfile();
  const existing = (profile.data?.full_name ?? "").split(" ");
  const [first, setFirst] = useState(existing[0] ?? "");
  const [last, setLast] = useState(existing.slice(1).join(" "));
  const [error, setError] = useState<string | null>(null);

  async function next() {
    const name = [first.trim(), last.trim()].filter(Boolean).join(" ");
    if (!name) return router.push("/onboarding/studios");
    try {
      await update.mutateAsync({ full_name: name });
      router.push("/onboarding/studios");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <OnboardingStep
      step={1}
      title="What should we call you?"
      body="Just so the app can say hello. You can change it any time under You."
      onSkip={() => router.push("/onboarding/studios")}
      footer={<Button title={first.trim() ? "Continue" : "Skip for now"} onPress={next} loading={update.isPending} />}
    >
      <Eyebrow>First name</Eyebrow>
      <Spacer size="xs" />
      <Input placeholder="Aoife" value={first} onChangeText={setFirst} autoFocus autoCapitalize="words" textContentType="givenName" autoComplete="given-name" returnKeyType="next" />
      <Spacer />
      <Eyebrow>Surname (optional)</Eyebrow>
      <Spacer size="xs" />
      <Input placeholder="Byrne" value={last} onChangeText={setLast} autoCapitalize="words" textContentType="familyName" autoComplete="family-name" returnKeyType="go" onSubmitEditing={next} />
      {error ? (
        <>
          <Spacer size="sm" />
          <Eyebrow>{error}</Eyebrow>
        </>
      ) : null}
    </OnboardingStep>
  );
}
