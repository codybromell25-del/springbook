import * as Application from "expo-application";
import { useRouter } from "expo-router";
import { Alert, ScrollView } from "react-native";

import { CalendarSettings } from "@/components/calendar-settings";
import { Button, Card, Header, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/data";
import { queryClient } from "@/lib/query";
import { supabase } from "@/lib/supabase";

export default function Settings() {
  const router = useRouter();
  const { session, signOut, role } = useAuth();
  const profile = useProfile();

  function confirmDelete() {
    Alert.alert(
      "Delete your account?",
      "This permanently deletes your classes, library edits, studios, logs and invoices. It can't be undone. Any App Store or Google Play subscription must be cancelled separately in your store account.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete everything",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase.functions.invoke("delete-account");
            if (error) return Alert.alert("Couldn't delete", error.message);
            queryClient.clear();
            await signOut();
          },
        },
      ]
    );
  }

  const ent = profile.data?.entitlement_source ?? "none";
  const entText =
    ent === "none"
      ? "Free — upgrade to unlock everything"
      : ent === "code"
        ? profile.data?.entitlement_expires_at
          ? `Access code · until ${new Date(profile.data.entitlement_expires_at).toLocaleDateString("en-IE")}`
          : "Access code · full access"
        : `Active (${ent})`;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Header title="You" eyebrow="Account" />

        <Card>
          <Text variant="bodyStrong">{profile.data?.full_name || "Your name"}</Text>
          <Text variant="small" tone="textSecondary">{session?.user.email}</Text>
          {role === "admin" ? <Text variant="small" tone="textMuted">Admin</Text> : null}
        </Card>
        <Spacer />

        <Card>
          <Text variant="bodyStrong">Subscription</Text>
          <Text variant="small" tone="textSecondary">{entText}</Text>
          <Spacer size="sm" />
          <Button title="Redeem a code" kind="secondary" onPress={() => router.push("/(tabs)/settings/redeem")} />
        </Card>
        <Spacer />

        <Card>
          <Text variant="bodyStrong">Invoice details</Text>
          <Text variant="small" tone="textSecondary">Name, address and bank details that appear on your invoices.</Text>
          <Spacer size="sm" />
          <Button title="Edit" kind="secondary" onPress={() => router.push("/(tabs)/settings/invoice-details")} />
        </Card>
        <Spacer />

        <CalendarSettings />
        <Spacer size="xl" />

        <Button title="Sign out" kind="ghost" onPress={signOut} />
        <Spacer size="sm" />
        <Button title="Delete account" kind="danger" onPress={confirmDelete} />
        <Spacer />
        <Text variant="small" tone="textMuted" style={{ textAlign: "center" }}>
          Spring Notes {Application.nativeApplicationVersion ?? "dev"}
        </Text>
      </ScrollView>
    </Screen>
  );
}
