import * as Application from "expo-application";
import { ScrollView } from "react-native";

import { Button, Card, Row, Screen, Spacer, Text } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/data";

export default function Settings() {
  const { session, signOut, role } = useAuth();
  const profile = useProfile();

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxl }}>
        <Row style={{ paddingVertical: Spacing.md }}>
          <Text variant="title">You</Text>
        </Row>

        <Card>
          <Text variant="bodyStrong">{profile.data?.full_name || "Your name"}</Text>
          <Text variant="small" tone="textSecondary">{session?.user.email}</Text>
          {role === "admin" ? (
            <Text variant="small" tone="textMuted">Admin</Text>
          ) : null}
        </Card>
        <Spacer />

        <Card>
          <Text variant="bodyStrong">Subscription</Text>
          <Text variant="small" tone="textSecondary">
            {profile.data?.entitlement_source === "none" ? "Free — upgrade to unlock everything" : `Active (${profile.data?.entitlement_source})`}
          </Text>
          <Spacer size="sm" />
          <Button title="Redeem a code" kind="secondary" onPress={() => {}} />
        </Card>
        <Spacer />

        <Card>
          <Text variant="bodyStrong">Invoice details</Text>
          <Text variant="small" tone="textSecondary">Name, address and bank details that appear on your invoices.</Text>
          <Spacer size="sm" />
          <Button title="Edit" kind="secondary" onPress={() => {}} />
        </Card>
        <Spacer size="xl" />

        <Button title="Sign out" kind="ghost" onPress={signOut} />
        <Spacer size="sm" />
        <Button title="Delete account" kind="danger" onPress={() => {}} />
        <Spacer />
        <Text variant="small" tone="textMuted" style={{ textAlign: "center" }}>
          Spring Notes {Application.nativeApplicationVersion ?? "dev"}
        </Text>
      </ScrollView>
    </Screen>
  );
}
