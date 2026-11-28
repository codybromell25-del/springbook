import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";

import { Button, Input, Row, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

export default function Redeem() {
  const router = useRouter();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function redeem() {
    setBusy(true);
    setMsg(null);
    const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string; label?: string; expires_at?: string | null }>("redeem-code", {
      body: { code },
    });
    setBusy(false);
    const err = error ? await errorMessage(error) : data?.error;
    if (err) return setMsg({ ok: false, text: err });
    qc.invalidateQueries({ queryKey: ["profile"] });
    setMsg({
      ok: true,
      text: data?.expires_at ? `You're in until ${new Date(data.expires_at).toLocaleDateString("en-IE")}.` : "You're in — full access, no expiry.",
    });
  }

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
        <Button title="‹ Back" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
      </Row>
      <Text variant="title">Redeem a code</Text>
      <Text tone="textSecondary">Got a code from a studio, course or the Spring Notes team? Enter it here.</Text>
      <Spacer size="lg" />
      <Input placeholder="CODE" autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={setCode} onSubmitEditing={redeem} returnKeyType="go" style={{ letterSpacing: 2, fontWeight: "600" }} />
      <Spacer size="sm" />
      <Button title="Redeem" onPress={redeem} loading={busy} disabled={code.trim().length < 4} />
      {msg ? (
        <>
          <Spacer />
          <Text tone={msg.ok ? "text" : "danger"} style={{ textAlign: "center" }}>
            {msg.text}
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

async function errorMessage(error: unknown): Promise<string> {
  const e = error as { context?: Response; message?: string };
  try {
    const body = await e.context?.json();
    if (body?.error) return body.error as string;
  } catch {
    /* fall through */
  }
  return e.message ?? "Something went wrong";
}
