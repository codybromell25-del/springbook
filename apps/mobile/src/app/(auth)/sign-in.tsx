import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

import { Button, Eyebrow, Input, Rule, Screen, Spacer, Text } from "@/components/ui";
import { Fonts, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

/**
 * Passwordless sign-in: email -> 6-digit code. The same account works on the
 * website, so someone who signed up and paid on the web just enters their email here.
 * Sign in with Apple is offered on iOS (required by Apple if we add Google later).
 */
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code" | "password">("email");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) setError(error.message);
    else setStage("code");
  }

  async function verify() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) setError(error.message);
  }

  async function signInWithPassword() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) setError(error.message);
  }

  async function apple() {
    try {
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
        nonce: hashedNonce,
      });
      if (!cred.identityToken) throw new Error("No identity token from Apple");
      const { error } = await supabase.auth.signInWithIdToken({ provider: "apple", token: cred.identityToken, nonce: rawNonce });
      if (error) throw error;
      const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(" ");
      if (name) await supabase.auth.updateUser({ data: { full_name: name } });
    } catch (e) {
      const err = e as { code?: string; message?: string };
      if (err.code !== "ERR_REQUEST_CANCELED") setError(err.message ?? "Apple sign-in failed");
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.wrap}>
          <Eyebrow>For Pilates instructors</Eyebrow>
          <Spacer size="sm" />
          <Text variant="display" style={{ fontFamily: Fonts.serifItalic, fontSize: 56, lineHeight: 58 }}>
            Spring Notes
          </Text>
          <Spacer size="sm" />
          <Text style={{ fontFamily: Fonts.serif, fontSize: 22, lineHeight: 28 }} tone="textSecondary">
            Plan your classes. Know what you&apos;re owed.
          </Text>
          <Rule ornament style={{ marginVertical: Spacing.xl }} />

          {stage === "email" ? (
            <>
              <Eyebrow>Email address</Eyebrow>
              <Spacer size="xs" />
              <Input
                placeholder="you@example.com"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={sendCode}
                returnKeyType="go"
              />
              <Spacer size="sm" />
              <Button title="Continue" onPress={sendCode} loading={busy} disabled={!email.includes("@")} />
              <Spacer size="sm" />
              <Text variant="small" tone="textMuted" style={{ textAlign: "center" }}>
                We&apos;ll email you a 6-digit code. No password needed.
              </Text>
              <Button title="Use a password instead" kind="ghost" onPress={() => setStage("password")} disabled={!email.includes("@")} />
            </>
          ) : stage === "password" ? (
            <>
              <Eyebrow>Password for {email.trim()}</Eyebrow>
              <Spacer size="xs" />
              <Input
                placeholder="Password"
                secureTextEntry
                textContentType="password"
                autoComplete="current-password"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={signInWithPassword}
                returnKeyType="go"
                autoFocus
              />
              <Spacer size="sm" />
              <Button title="Sign in" onPress={signInWithPassword} loading={busy} disabled={password.length < 6} />
              <Spacer size="xs" />
              <Button title="Email me a code instead" kind="ghost" onPress={() => setStage("email")} />
            </>
          ) : (
            <>
              <Eyebrow>Code sent to {email.trim()}</Eyebrow>
              <Spacer size="xs" />
              <Input
                placeholder="000000"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                value={code}
                onChangeText={setCode}
                onSubmitEditing={verify}
                maxLength={8}
                autoFocus
                style={{ fontFamily: Fonts.serif, fontSize: 24, letterSpacing: 6, textAlign: "center" }}
              />
              <Spacer size="sm" />
              <Button title="Sign in" onPress={verify} loading={busy} disabled={code.length < 6} />
              <Spacer size="xs" />
              <Button title="Use a different email" kind="ghost" onPress={() => setStage("email")} />
            </>
          )}

          {Platform.OS === "ios" && stage === "email" ? (
            <>
              <Spacer size="lg" />
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={4}
                style={{ height: 50 }}
                onPress={apple}
              />
            </>
          ) : null}

          {error ? (
            <>
              <Spacer />
              <Text variant="small" tone="danger" style={{ textAlign: "center" }}>
                {error}
              </Text>
            </>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", paddingBottom: Spacing.xxl, maxWidth: 420, width: "100%", alignSelf: "center" },
});
