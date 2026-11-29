/**
 * Shared shell for the three first-run steps: progress eyebrow ("1 of 3"),
 * serif question, a Skip link that is always there, and the content below.
 */
import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Eyebrow, Rule, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";

export function OnboardingStep({
  step,
  title,
  body,
  onSkip,
  skipLabel = "Skip",
  footer,
  children,
}: PropsWithChildren<{ step: 1 | 2 | 3; title: string; body?: string; onSkip: () => void; skipLabel?: string; footer?: React.ReactNode }>) {
  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: Spacing.lg }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: Spacing.md, minHeight: 44 }}>
            <Eyebrow>{step} of 3</Eyebrow>
            <Pressable onPress={onSkip} hitSlop={12} accessibilityRole="button" accessibilityLabel={skipLabel}>
              <Text variant="small" tone="textSecondary" style={{ fontSize: 14 }}>
                {skipLabel}
              </Text>
            </Pressable>
          </View>
          <Spacer size="lg" />
          <Text variant="title">{title}</Text>
          {body ? (
            <Text tone="textSecondary" style={{ marginTop: Spacing.sm }}>
              {body}
            </Text>
          ) : null}
          <Rule ornament style={{ marginVertical: Spacing.lg }} />
          {children}
          <View style={{ flex: 1 }} />
          {footer ? (
            <>
              <Spacer size="lg" />
              {footer}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
